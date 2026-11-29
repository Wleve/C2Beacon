import base64

def xor_bytes(data: bytes, key: str | bytes) -> bytes:
    if isinstance(key, str):
        key = key.encode()
    if not key:
        raise ValueError("key must not be empty")
    return bytes(b ^ key[i % len(key)] for i, b in enumerate(data))

def encode(payload: str, key: str) -> str:
    raw = payload.encode("utf-8")
    xored = xor_bytes(raw, key)
    return base64.b64encode(xored).decode('ascii')

def decode(payload: str, key: str) -> str:
    xored = base64.b64decode(payload)
    raw = xor_bytes(xored, key)
    return raw.decode("utf-8")
    