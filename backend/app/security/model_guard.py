import os
import hashlib
import logging

logger = logging.getLogger("phishguard.security.model_guard")

class ModelIntegrityError(SecurityError if "SecurityError" in globals() else RuntimeError):
    """Raised when model file hash does not match the expected cryptographic baseline."""
    pass

def compute_file_sha256(filepath: str) -> str:
    """Compute the SHA-256 hash of a file on disk in streaming chunks."""
    if not os.path.exists(filepath):
        raise FileNotFoundError(f"Model file not found at: {filepath}")
    
    sha256 = hashlib.sha256()
    with open(filepath, "rb") as f:
        while chunk := f.read(65536):
            sha256.update(chunk)
    return sha256.hexdigest().lower()

def verify_model_integrity(model_path: str, expected_hash: str) -> str:
    """
    Unsafe Model Loading Guard.
    
    Verifies that the serialized model file has not been tampered with or replaced
    with an adversarial payload (which could execute arbitrary code during unpickling).
    Halts execution before pickle.load() if integrity fails.
    """
    computed = compute_file_sha256(model_path)
    clean_expected = expected_hash.strip().lower()

    if computed != clean_expected:
        err_msg = (
            f"CRITICAL SECURITY ALERT: Model file integrity check failed! "
            f"Expected SHA-256 [{clean_expected}] but found [{computed}]. "
            f"Server startup aborted to prevent malicious pickle execution."
        )
        logger.critical(err_msg)
        raise ModelIntegrityError(err_msg)

    logger.info(f"Model integrity verified successfully. SHA-256: {computed}")
    return computed
