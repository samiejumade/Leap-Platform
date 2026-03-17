import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

@Injectable()
export class IpfsService {
  private readonly logger = new Logger(IpfsService.name);
  private readonly pinataApiUrl = 'https://api.pinata.cloud';

  constructor(private readonly config: ConfigService) {}

  private get headers() {
    const jwt = this.config.get<string>('PINATA_JWT');
    if (jwt) return { Authorization: `Bearer ${jwt}` };
    return {
      pinata_api_key:    this.config.get<string>('PINATA_API_KEY'),
      pinata_secret_api_key: this.config.get<string>('PINATA_API_SECRET'),
    };
  }

  /**
   * Upload a PDF buffer to IPFS via Pinata.
   * Returns the IPFS CID (content identifier).
   */
  async uploadPdf(pdfBuffer: Buffer, fileName: string, metadata: Record<string, string> = {}): Promise<string> {
    const FormData = require('form-data');
    const form = new FormData();
    form.append('file', pdfBuffer, { filename: fileName, contentType: 'application/pdf' });

    const pinataMetadata = JSON.stringify({ name: fileName, keyvalues: metadata });
    form.append('pinataMetadata', pinataMetadata);

    const pinataOptions = JSON.stringify({ cidVersion: 1 });
    form.append('pinataOptions', pinataOptions);

    const response = await axios.post(`${this.pinataApiUrl}/pinning/pinFileToIPFS`, form, {
      headers: { ...this.headers, ...form.getHeaders() },
      maxBodyLength: Infinity,
    });

    const cid = response.data.IpfsHash;
    this.logger.log(`Certificate PDF uploaded to IPFS: ${cid}`);
    return cid;
  }

  /**
   * Upload JSON metadata to IPFS via Pinata.
   */
  async uploadJson(data: Record<string, unknown>, name: string): Promise<string> {
    const response = await axios.post(
      `${this.pinataApiUrl}/pinning/pinJSONToIPFS`,
      { pinataContent: data, pinataMetadata: { name } },
      { headers: this.headers },
    );

    const cid = response.data.IpfsHash;
    this.logger.log(`Certificate JSON uploaded to IPFS: ${cid}`);
    return cid;
  }

  /** Build the public gateway URL for a CID */
  getGatewayUrl(cid: string): string {
    const gateway = this.config.get<string>('IPFS_GATEWAY_URL', 'https://gateway.pinata.cloud/ipfs');
    return `${gateway}/${cid}`;
  }

  /** Unpin a CID from Pinata (cleanup on revocation) */
  async unpin(cid: string): Promise<void> {
    try {
      await axios.delete(`${this.pinataApiUrl}/pinning/unpin/${cid}`, { headers: this.headers });
      this.logger.log(`Unpinned from IPFS: ${cid}`);
    } catch (err) {
      this.logger.warn(`Failed to unpin ${cid}: ${err.message}`);
    }
  }
}
