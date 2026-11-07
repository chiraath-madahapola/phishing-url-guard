"""
Unicode Homoglyph & Confusable Character Normalization Module
Adversarial Security Defense: Unicode Homoglyph Evasion Mitigation

Adversarial phishers substitute standard Latin characters with visually identical
Cyrillic, Greek, or mathematical symbols (e.g., 'pаypal.com' using Cyrillic 'а' U+0430)
or insert invisible zero-width spaces (U+200B) to disrupt lexical pattern matching.

This module applies Unicode NFKC normalization and an explicit confusables mapping
table to neutralize evasion attacks before feature extraction.
"""

import unicodedata
from typing import Tuple, List

# Common Cyrillic & Greek homoglyphs used to impersonate Latin letters
HOMOGLYPH_MAP = {
    # Cyrillic look-alikes
    '\u0430': 'a',  # Cyrillic small letter a
    '\u0410': 'A',  # Cyrillic capital letter A
    '\u0435': 'e',  # Cyrillic small letter ie
    '\u0415': 'E',  # Cyrillic capital letter IE
    '\u043e': 'o',  # Cyrillic small letter o
    '\u041e': 'O',  # Cyrillic capital letter O
    '\u0440': 'p',  # Cyrillic small letter er
    '\u0420': 'P',  # Cyrillic capital letter ER
    '\u0441': 'c',  # Cyrillic small letter es
    '\u0421': 'C',  # Cyrillic capital letter ES
    '\u0443': 'y',  # Cyrillic small letter u
    '\u0423': 'Y',  # Cyrillic capital letter U
    '\u0445': 'x',  # Cyrillic small letter ha
    '\u0425': 'X',  # Cyrillic capital letter HA
    '\u0456': 'i',  # Cyrillic small letter byelorussian-ukrainian i
    '\u0406': 'I',  # Cyrillic capital letter BYELORUSSIAN-UKRAINIAN I
    '\u0458': 'j',  # Cyrillic small letter je
    '\u0408': 'J',  # Cyrillic capital letter JE
    '\u0455': 's',  # Cyrillic small letter dze
    '\u0412': 'B',  # Cyrillic capital letter VE
    '\u041d': 'H',  # Cyrillic capital letter EN
    '\u041c': 'M',  # Cyrillic capital letter EM
    '\u0422': 'T',  # Cyrillic capital letter TE

    # Greek look-alikes
    '\u03b1': 'a',  # Greek small letter alpha
    '\u03bf': 'o',  # Greek small letter omicron
    '\u03c1': 'p',  # Greek small letter rho
    '\u03bd': 'v',  # Greek small letter nu
    '\u039f': 'O',  # Greek capital letter OMICRON
    '\u0391': 'A',  # Greek capital letter ALPHA
    '\u0392': 'B',  # Greek capital letter BETA
    '\u0395': 'E',  # Greek capital letter EPSILON
    '\u0396': 'Z',  # Greek capital letter ZETA
    '\u0397': 'H',  # Greek capital letter ETA
    '\u0399': 'I',  # Greek capital letter IOTA
    '\u039a': 'K',  # Greek capital letter KAPPA
    '\u039c': 'M',  # Greek capital letter MU
    '\u039d': 'N',  # Greek capital letter NU
    '\u03a4': 'T',  # Greek capital letter TAU
    '\u03a7': 'X',  # Greek capital letter CHI
    '\u03a5': 'Y',  # Greek capital letter UPSILON

    # Zero-width & invisible bypass characters
    '\u200b': '',   # Zero-width space
    '\u200c': '',   # Zero-width non-joiner
    '\u200d': '',   # Zero-width joiner
    '\ufeff': '',   # Zero-width no-break space / BOM
    '\u00ad': '',   # Soft hyphen
    '\u202a': '',   # Left-to-right embedding
    '\u202e': '',   # Right-to-left override
}

def normalize_url(url: str) -> Tuple[str, List[str]]:
    """
    Normalizes a URL string by stripping zero-width characters, resolving homoglyphs
    to standard ASCII Latin equivalents, and applying Unicode NFKC normalization.

    Returns:
        Tuple[str, List[str]]: (normalized_url, list_of_detected_homoglyph_descriptions)
    """
    detected_homoglyphs = []

    # Step 1: Strip zero-width and invisible characters
    cleaned_chars = []
    for char in url:
        if char in ('\u200b', '\u200c', '\u200d', '\ufeff', '\u00ad', '\u202a', '\u202e'):
            detected_homoglyphs.append(f"Invisible/Zero-width character U+{ord(char):04X}")
        else:
            cleaned_chars.append(char)
    stage1 = "".join(cleaned_chars)

    # Step 2: Canonical Unicode compatibility decomposition (NFKC)
    # This automatically normalizes full-width characters (e.g. ｇｏｏｇｌｅ -> google)
    nfkc_normalized = unicodedata.normalize("NFKC", stage1)

    # Step 3: Replace explicit cross-script homoglyphs (e.g. Cyrillic/Greek to Latin)
    final_chars = []
    for char in nfkc_normalized:
        if char in HOMOGLYPH_MAP:
            replacement = HOMOGLYPH_MAP[char]
            char_name = unicodedata.name(char, f"U+{ord(char):04X}")
            detected_homoglyphs.append(f"Confusable '{char}' ({char_name}) -> '{replacement}'")
            final_chars.append(replacement)
        else:
            final_chars.append(char)

    normalized_url = "".join(final_chars)
    return normalized_url, detected_homoglyphs
