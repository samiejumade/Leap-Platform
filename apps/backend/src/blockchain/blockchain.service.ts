import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ethers } from 'ethers';

// Minimal ABI for CertificateRegistry (only functions we call)
const CERTIFICATE_REGISTRY_ABI = [
  'function issueCertificate(string certificateId, string studentId, string studentName, string courseName, string institution, string ipfsHash) external',
  'function verifyCertificate(string certificateId) external view returns (tuple(string certificateId, string studentName, string courseName, string institution, string ipfsHash, uint256 issueDate, bool revoked) cert, bool isValid)',
  'function revokeCertificate(string certificateId, string reason) external',
  'function certificateExists(string certificateId) external view returns (bool)',
  'function getCertificate(string certificateId) external view returns (tuple(string certificateId, string studentName, string courseName, string institution, string ipfsHash, uint256 issueDate, bool revoked))',
  'event CertificateIssued(string indexed certificateId, string indexed studentId, string courseName, string ipfsHash, uint256 issueDate)',
  'event CertificateRevoked(string indexed certificateId, uint256 revokedAt, string reason)',
];

export interface OnChainCertificate {
  certificateId: string;
  studentName:   string;
  courseName:    string;
  institution:   string;
  ipfsHash:      string;
  issueDate:     bigint;
  revoked:       boolean;
}

@Injectable()
export class BlockchainService implements OnModuleInit {
  private readonly logger = new Logger(BlockchainService.name);
  private provider: ethers.JsonRpcProvider;
  private signer:   ethers.Wallet;
  private contract: ethers.Contract;

  constructor(private readonly config: ConfigService) {}

  async onModuleInit() {
    const rpcUrl  = this.config.get<string>('BESU_RPC_URL', 'http://localhost:8545');
    const privKey = this.config.get<string>('SIGNER_PRIVATE_KEY');
    const contractAddress = this.config.get<string>('CERTIFICATE_REGISTRY_ADDRESS');

    if (!privKey) {
      this.logger.warn('SIGNER_PRIVATE_KEY not set — blockchain operations will fail');
      return;
    }
    if (!contractAddress || contractAddress === '0x0000000000000000000000000000000000000000') {
      this.logger.warn('CERTIFICATE_REGISTRY_ADDRESS not set — deploy contracts first');
      return;
    }

    try {
      this.provider = new ethers.JsonRpcProvider(rpcUrl);
      this.signer   = new ethers.Wallet(privKey, this.provider);
      this.contract = new ethers.Contract(contractAddress, CERTIFICATE_REGISTRY_ABI, this.signer);

      const network = await this.provider.getNetwork();
      this.logger.log(`Connected to Besu network: chainId=${network.chainId}, RPC=${rpcUrl}`);
      this.logger.log(`Signer address: ${this.signer.address}`);
      this.logger.log(`Contract address: ${contractAddress}`);
    } catch (err) {
      this.logger.error('Failed to connect to Hyperledger Besu:', err.message);
    }
  }

  /**
   * Issue a certificate on-chain.
   * Returns the transaction hash and block number.
   */
  async issueCertificate(params: {
    certificateId: string;
    studentId:     string;
    studentName:   string;
    courseName:    string;
    institution:   string;
    ipfsHash:      string;
  }): Promise<{ txHash: string; blockNumber: number }> {
    if (!this.contract) throw new Error('Blockchain not connected. Check BESU_RPC_URL and CERTIFICATE_REGISTRY_ADDRESS.');

    this.logger.log(`Issuing certificate on-chain: ${params.certificateId}`);

    const tx = await this.contract.issueCertificate(
      params.certificateId,
      params.studentId,
      params.studentName,
      params.courseName,
      params.institution,
      params.ipfsHash,
      { gasLimit: 500_000 }, // Private Besu: gasPrice=0, but gasLimit still needed
    );

    this.logger.log(`TX submitted: ${tx.hash}. Waiting for confirmation...`);
    const receipt = await tx.wait(1); // Wait for 1 block confirmation

    this.logger.log(`Certificate issued on-chain. Block: ${receipt.blockNumber}, TX: ${tx.hash}`);
    return { txHash: tx.hash, blockNumber: receipt.blockNumber };
  }

  /**
   * Verify a certificate on-chain. Read-only — no gas needed.
   */
  async verifyCertificate(certificateId: string): Promise<{ cert: OnChainCertificate; isValid: boolean }> {
    if (!this.contract) throw new Error('Blockchain not connected');

    const [cert, isValid] = await this.contract.verifyCertificate(certificateId);
    return {
      cert: {
        certificateId: cert.certificateId,
        studentName:   cert.studentName,
        courseName:    cert.courseName,
        institution:   cert.institution,
        ipfsHash:      cert.ipfsHash,
        issueDate:     cert.issueDate,
        revoked:       cert.revoked,
      },
      isValid,
    };
  }

  /** Check if a certificate already exists on-chain */
  async certificateExists(certificateId: string): Promise<boolean> {
    if (!this.contract) return false;
    return this.contract.certificateExists(certificateId);
  }

  /** Revoke a certificate on-chain (admin only) */
  async revokeCertificate(certificateId: string, reason: string): Promise<{ txHash: string }> {
    if (!this.contract) throw new Error('Blockchain not connected');
    const tx = await this.contract.revokeCertificate(certificateId, reason, { gasLimit: 200_000 });
    await tx.wait(1);
    return { txHash: tx.hash };
  }

  /** Get signer's Ethereum address */
  get signerAddress(): string {
    return this.signer?.address ?? 'Not connected';
  }
}
