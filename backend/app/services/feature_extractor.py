"""
Lexical & Academic Feature Extraction Engine
Offline lexical feature extraction pipeline for URL threat classification.
100% offline, zero network lookups (No DNS, No WHOIS, No HTML fetching).
"""

import math
import re
import ipaddress
import urllib.parse
from typing import Dict, Any

SUSPICIOUS_TLDS = {
    'xyz', 'top', 'club', 'work', 'click', 'loan', 'buzz', 'fit', 'icu', 
    'rest', 'country', 'cf', 'tk', 'ml', 'ga', 'gq', 'kim', 'vip', 
    'monster', 'beauty', 'surf', 'cyou', 'hair', 'sbs', 'quest', 'cfd', 
    'cam', 'live', 'support', 'account', 'bid', 'win', 'date', 'download', 
    'review', 'stream', 'trade', 'racing', 'party', 'gdn', 'mom', 'space',
    'site', 'online', 'fun', 'bar', 'press', 'host', 'pw', 'su', 'cc',
    'link', 'app', 'ru', 'cn', 'info'
}

TARGET_BRANDS = [
    'paypal', 'google', 'apple', 'amazon', 'microsoft', 
    'netflix', 'chase', 'bankofamerica', 'wellsfargo', 'ebay', 
    'facebook', 'instagram', 'binance', 'coinbase', 'citibank',
    'icloud', 'dropbox', 'steam', 'whatsapp', 'roblox', 'twitter'
]

SENSITIVE_WORDS = [
    'login', 'signin', 'verify', 'verification', 'account', 'banking', 
    'secure', 'update', 'wallet', 'confirm', 'password', 'service', 
    'admin', 'credential', 'auth', 'recover', 'webscr', 'ebayisapi'
]

TWO_PART_CCTLDS = {'co', 'com', 'edu', 'gov', 'net', 'org', 'ac', 'mil', 'nom', 'gen'}

FEATURE_COLUMNS = [
    'excessive_length', 'uses_ip', 'suspicious_tld', 'homograph_risk', 
    'subdomain_count', 'has_at_symbol', 'dash_count',
    'url_length', 'host_length', 'path_length', 'dot_count', 
    'slash_count', 'digit_count', 'digit_ratio', 'entropy', 
    'has_sensitive_words', 'has_query'
]

LEET_PATTERNS = [
    re.compile(r'paypa[1i]', re.IGNORECASE),
    re.compile(r'g[0o]0gle|g0[0o]gle', re.IGNORECASE),
    re.compile(r'app[1i]e', re.IGNORECASE),
    re.compile(r'amaz0n', re.IGNORECASE),
    re.compile(r'netf[1i]x', re.IGNORECASE),
    re.compile(r'faceb[0o]0k|faceb0[0o]k', re.IGNORECASE),
    re.compile(r'micr0s0ft', re.IGNORECASE)
]

IP_REGEX = re.compile(r'^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$')

def calculate_shannon_entropy(text: str) -> float:
    """Calculate Shannon character entropy measuring randomness."""
    if not text:
        return 0.0
    length = len(text)
    probabilities = [float(text.count(char)) / length for char in set(text)]
    return - sum([p * math.log(p) / math.log(2.0) for p in probabilities])

def extract_features(url: str) -> Dict[str, Any]:
    """
    Extract 17 lexical and academic features from a URL string offline.
    Guaranteed thread-safe and non-blocking.
    """
    url_str = str(url).strip()
    url_len = len(url_str)
    
    # 1. Excessive length
    excessive_length = 1 if url_len > 65 else 0

    # Ensure URL is parseable
    if not re.match(r'^[a-zA-Z]+://', url_str):
        parseable_url = 'http://' + url_str
    else:
        parseable_url = url_str

    try:
        parsed = urllib.parse.urlsplit(parseable_url)
        raw_netloc = parsed.netloc.split(':')[0].strip().lower()
        path = parsed.path.lower()
        query = parsed.query.lower()
    except Exception:
        raw_netloc = url_str.split('/')[0].strip().lower()
        path = ''
        query = ''

    clean_host = raw_netloc.split('@')[-1]
    host_len = len(clean_host)
    path_len = len(path)

    # 2. Uses IP
    uses_ip = 0
    try:
        ipaddress.ip_address(clean_host)
        uses_ip = 1
    except ValueError:
        if IP_REGEX.search(clean_host):
            uses_ip = 1

    # Normalize host without standard www prefix
    domain_host = re.sub(r'^www\.', '', clean_host)
    domain_parts = [p for p in domain_host.split('.') if p]

    # 3. Suspicious TLD
    suspicious_tld = 0
    if len(domain_parts) >= 2 and not uses_ip:
        tld = domain_parts[-1].lower()
        if tld in SUSPICIOUS_TLDS:
            suspicious_tld = 1

    # 4. Homograph & Brand Impersonation
    homograph_risk = 0
    if 'xn--' in clean_host:
        homograph_risk = 1
    
    if not homograph_risk:
        try:
            clean_host.encode('ascii')
        except UnicodeEncodeError:
            homograph_risk = 1

    # Leetspeak brand substitutions
    if not homograph_risk and not uses_ip:
        if any(pat.search(domain_host) for pat in LEET_PATTERNS):
            homograph_risk = 1

    if not homograph_risk and not uses_ip:
        for brand in TARGET_BRANDS:
            if brand in domain_host or brand in path:
                is_legit_domain = (
                    domain_host == brand + '.com' or 
                    domain_host.endswith('.' + brand + '.com') or
                    re.search(r'(^|\.)' + re.escape(brand) + r'\.(com|org|net|co|edu|gov|io)(\.[a-z]{2})?$', domain_host)
                )
                if not is_legit_domain:
                    homograph_risk = 1
                    break

    # 5. Subdomain count
    subdomain_count = 0
    if not uses_ip and len(domain_parts) > 2:
        if len(domain_parts) >= 3 and domain_parts[-2] in TWO_PART_CCTLDS and len(domain_parts[-1]) <= 3:
            subdomain_count = max(0, len(domain_parts) - 3)
        else:
            subdomain_count = max(0, len(domain_parts) - 2)

    # 6. Has '@' symbol
    has_at_symbol = 1 if '@' in url_str else 0

    # 7. Dash count
    dash_count = domain_host.count('-') + (1 if '-' in path else 0)

    # Academic Innovation Features
    dot_count = url_str.count('.')
    slash_count = path.count('/')
    digit_count = sum(c.isdigit() for c in url_str)
    digit_ratio = float(digit_count) / max(1.0, float(url_len))
    entropy = calculate_shannon_entropy(url_str)
    has_sensitive_words = 1 if any(word in url_str.lower() for word in SENSITIVE_WORDS) else 0
    has_query = 1 if query else 0

    return {
        'excessive_length': int(excessive_length),
        'uses_ip': int(uses_ip),
        'suspicious_tld': int(suspicious_tld),
        'homograph_risk': int(homograph_risk),
        'subdomain_count': int(subdomain_count),
        'has_at_symbol': int(has_at_symbol),
        'dash_count': int(dash_count),
        'url_length': int(url_len),
        'host_length': int(host_len),
        'path_length': int(path_len),
        'dot_count': int(dot_count),
        'slash_count': int(slash_count),
        'digit_count': int(digit_count),
        'digit_ratio': float(digit_ratio),
        'entropy': float(entropy),
        'has_sensitive_words': int(has_sensitive_words),
        'has_query': int(has_query)
    }
