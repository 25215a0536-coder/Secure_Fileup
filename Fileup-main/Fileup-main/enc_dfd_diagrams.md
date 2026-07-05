# ENC System — Data Flow Diagrams

---

## Level 0 DFD — Context Diagram

```mermaid
flowchart LR
    U(["👤 User"]) -- "Upload / Auth" --> ENC["🔒 ENC System"]
    ENC -- "File / Status" --> U
    ENC -- "Encrypted Data" --> S3[("☁️ AWS S3")]
    S3 -- "Encrypted Data" --> ENC
```

---

## Level 1 DFD — Process View

```mermaid
flowchart TD
    U(["👤 User"])
    S3[("☁️ AWS S3")]
    DB1[("User DB")]
    DB2[("Metadata DB")]

    U -- "Credentials" --> P1["1.0 Auth"]
    P1 -. "Verify" .-> DB1
    P1 -- "JWT" --> U

    U -- "Raw File" --> P2["2.0 Encrypt\n& Upload"]
    P2 -. "Save Metadata" .-> DB2
    P2 -- "Encrypted Blob" --> S3

    U -- "File Request" --> P3["3.0 Retrieve\n& Decrypt"]
    P3 -. "Lookup" .-> DB2
    S3 -- "Encrypted Blob" --> P3
    P3 -- "Decrypted File" --> U
```

---

## Level 2 DFD — Encryption & Access

```mermaid
flowchart TD
    U(["👤 User"])
    KV[("Key Vault")]
    PM[("Permissions")]
    LK[("Links DB")]

    U -- "Credentials" --> A1["1.1 Validate\n& Issue JWT"]
    U -- "JWT + Request" --> A2["1.2 RBAC\nCheck"]
    A2 -. "Check" .-> PM
    A2 -- "Granted / Denied" --> U

    U -- "Raw File" --> E1["2.1 Generate\nAES Key"]
    E1 -- "Key" --> E2["2.2 AES-256\nEncrypt"]
    E1 -. "Store Key" .-> KV
    E2 -- "Encrypted Blob" --> U

    U -- "Share Request" --> S1["3.1 Generate\nSigned Link"]
    S1 -. "Store" .-> LK
    S1 -- "Shareable URL" --> U
```
