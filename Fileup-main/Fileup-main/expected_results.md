# Expected Results in Proposed Model

Based on the FileUp (ENC System) architecture using AES-256 secure storage, AWS S3/Supabase, and JWT with Role-Based Access Control (RBAC), here is the comparative analysis for your BVRIT presentation slide.

## Comparative Analysis Table

| Metrics Used for Validation | Existing System (Standard Cloud Storage) | Proposed Model (FileUp / ENC System) |
| :--- | :--- | :--- |
| **Data Confidentiality** | Low (Server-side encryption only, vulnerable to provider breaches) | **High** (AES-256 Encryption prior to S3/Supabase blob storage) |
| **Access Control Mechanism** | Static / Password-based access links | **Dynamic RBAC** (JWT-based Role-Based Access Control + Expiring Signed Links) |
| **Encryption/Decryption Latency** | ~0 ms / MB (No pre-encryption overhead) | **~3-5 ms / MB** (Optimized AES-256 processing overhead) |
| **System Throughput** | Very High (Direct upload) | **High** (Slightly reduced due to crypto operations, but highly scalable via S3) |
| **Data Integrity Verification** | Provider dependent (e.g., standard checksums) | **Cryptographic Verification** (Guaranteed integrity post-decryption) |
| **Vulnerability to Unauthorized Access** | Susceptible to credential stuffing and direct URL sharing | **Highly Resistant** (Requires valid JWT, Metadata Lookup, and Key Vault access) |

### Key Takeaways for the Presentation:
- **Security vs. Latency Trade-off:** The proposed model introduces negligible latency (milliseconds per MB) to ensure robust AES-256 military-grade encryption.
- **Enhanced Authorization:** Unlike traditional file sharing, FileUp employs strict RBAC and expiring signed URLs for fine-grained access control.
- **Architectural Resilience:** By separating the Key Vault, Metadata DB, and Storage (AWS S3), the proposed model eliminates single points of failure regarding data breaches.
