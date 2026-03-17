// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title CertificateRegistry
 * @author MetaLearn Platform
 * @notice Immutable on-chain registry for course completion certificates.
 *         All transactions are signed by the backend server — no user wallets required.
 * @dev Deployed on a private Hyperledger Besu network (QBFT consensus, gasPrice=0).
 */
contract CertificateRegistry {

    // ─── Access Control ────────────────────────────────────────────────────────

    address public owner;
    mapping(address => bool) public authorizedIssuers;

    modifier onlyOwner() {
        require(msg.sender == owner, "CertificateRegistry: caller is not owner");
        _;
    }

    modifier onlyIssuer() {
        require(
            authorizedIssuers[msg.sender] || msg.sender == owner,
            "CertificateRegistry: caller is not an authorized issuer"
        );
        _;
    }

    // ─── Data Structures ───────────────────────────────────────────────────────

    /**
     * @notice Core certificate record stored on-chain.
     * @dev Only metadata is stored here. Full certificate PDF is on IPFS (ipfsHash).
     */
    struct Certificate {
        string  certificateId;   // Unique cert ID: CERT-{year}-{nanoid}
        string  studentName;     // Student's full name
        string  courseName;      // Name of the completed course
        string  institution;     // Issuing institution name
        string  ipfsHash;        // IPFS CID of the certificate PDF + JSON metadata
        uint256 issueDate;       // Unix timestamp of issuance (block.timestamp)
        bool    revoked;         // True if certificate has been revoked
    }

    // ─── Storage ──────────────────────────────────────────────────────────────

    /// @notice certificateId → Certificate
    mapping(string => Certificate) private certificates;

    /// @notice studentId (off-chain UUID as string) → array of certificateIds
    mapping(string => string[]) private studentCertificates;

    /// @notice Total number of certificates ever issued
    uint256 public totalIssued;

    // ─── Events ───────────────────────────────────────────────────────────────

    event CertificateIssued(
        string indexed certificateId,
        string indexed studentId,
        string          courseName,
        string          ipfsHash,
        uint256         issueDate
    );

    event CertificateRevoked(
        string indexed certificateId,
        uint256         revokedAt,
        string          reason
    );

    event IssuerAdded(address indexed issuer);
    event IssuerRemoved(address indexed issuer);

    // ─── Constructor ──────────────────────────────────────────────────────────

    constructor() {
        owner = msg.sender;
        authorizedIssuers[msg.sender] = true;
    }

    // ─── Access Control Functions ─────────────────────────────────────────────

    /**
     * @notice Grant issuer role to a backend signer address.
     * @param issuer Ethereum address of the backend service signer.
     */
    function addIssuer(address issuer) external onlyOwner {
        require(issuer != address(0), "CertificateRegistry: zero address");
        authorizedIssuers[issuer] = true;
        emit IssuerAdded(issuer);
    }

    /**
     * @notice Revoke issuer role from an address.
     */
    function removeIssuer(address issuer) external onlyOwner {
        authorizedIssuers[issuer] = false;
        emit IssuerRemoved(issuer);
    }

    // ─── Core Functions ───────────────────────────────────────────────────────

    /**
     * @notice Issue a new certificate on-chain.
     * @dev Called by the backend Certificate Service (server-signed TX, no user wallet).
     *      Reverts if certificate already exists — ensuring idempotency.
     * @param certificateId  Unique identifier (e.g. CERT-2025-A7K3L9)
     * @param studentId      Off-chain student UUID (PostgreSQL)
     * @param studentName    Full name of the student
     * @param courseName     Name of the completed course
     * @param institution    Issuing institution name
     * @param ipfsHash       IPFS CID of the certificate PDF
     */
    function issueCertificate(
        string calldata certificateId,
        string calldata studentId,
        string calldata studentName,
        string calldata courseName,
        string calldata institution,
        string calldata ipfsHash
    ) external onlyIssuer {
        require(bytes(certificateId).length > 0, "CertificateRegistry: empty certificateId");
        require(!certificateExists(certificateId), "CertificateRegistry: certificate already issued");

        certificates[certificateId] = Certificate({
            certificateId: certificateId,
            studentName:   studentName,
            courseName:    courseName,
            institution:   institution,
            ipfsHash:      ipfsHash,
            issueDate:     block.timestamp,
            revoked:       false
        });

        studentCertificates[studentId].push(certificateId);
        totalIssued++;

        emit CertificateIssued(certificateId, studentId, courseName, ipfsHash, block.timestamp);
    }

    /**
     * @notice Verify a certificate — returns full details.
     * @dev Read-only call, no gas, no auth required. Used by the public verification portal.
     * @param certificateId The certificate ID to verify.
     * @return cert The Certificate struct.
     * @return isValid True if certificate exists and has NOT been revoked.
     */
    function verifyCertificate(string calldata certificateId)
        external
        view
        returns (Certificate memory cert, bool isValid)
    {
        require(certificateExists(certificateId), "CertificateRegistry: certificate not found");
        cert = certificates[certificateId];
        isValid = !cert.revoked;
    }

    /**
     * @notice Revoke a certificate (admin/issuer only).
     * @dev Revocation is permanent and recorded on-chain. Certificate data remains
     *      visible but isValid will return false. IPFS file is NOT deleted.
     * @param certificateId The certificate ID to revoke.
     * @param reason        Human-readable reason for revocation (stored in event).
     */
    function revokeCertificate(
        string calldata certificateId,
        string calldata reason
    ) external onlyIssuer {
        require(certificateExists(certificateId), "CertificateRegistry: certificate not found");
        require(!certificates[certificateId].revoked, "CertificateRegistry: already revoked");

        certificates[certificateId].revoked = true;

        emit CertificateRevoked(certificateId, block.timestamp, reason);
    }

    /**
     * @notice Check if a certificate has been issued.
     * @param certificateId The certificate ID to check.
     * @return True if the certificate exists in the registry.
     */
    function certificateExists(string calldata certificateId)
        public
        view
        returns (bool)
    {
        return bytes(certificates[certificateId].certificateId).length > 0;
    }

    /**
     * @notice Get all certificate IDs for a student.
     * @param studentId Off-chain UUID of the student.
     * @return Array of certificateId strings.
     */
    function getStudentCertificates(string calldata studentId)
        external
        view
        returns (string[] memory)
    {
        return studentCertificates[studentId];
    }

    /**
     * @notice Get raw certificate data (without validity check).
     * @param certificateId The certificate ID.
     */
    function getCertificate(string calldata certificateId)
        external
        view
        returns (Certificate memory)
    {
        require(certificateExists(certificateId), "CertificateRegistry: certificate not found");
        return certificates[certificateId];
    }
}
