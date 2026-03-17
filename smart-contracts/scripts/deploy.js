const { ethers } = require("hardhat");
require("dotenv").config({ path: "../../.env" });
const fs = require("fs");
const path = require("path");

/**
 * Deploy CertificateRegistry to Hyperledger Besu.
 * After deployment, update CERTIFICATE_REGISTRY_ADDRESS in .env.
 *
 * Usage:
 *   npx hardhat run scripts/deploy.js --network besu
 */
async function main() {
  console.log("🚀 Deploying CertificateRegistry to Hyperledger Besu...\n");

  const [deployer] = await ethers.getSigners();
  console.log(`📝 Deployer address: ${deployer.address}`);

  const balance = await deployer.provider.getBalance(deployer.address);
  console.log(`💰 Deployer balance: ${ethers.formatEther(balance)} ETH\n`);

  // ── Deploy CertificateRegistry ─────────────────────────────────────────────
  const CertificateRegistry = await ethers.getContractFactory("CertificateRegistry");
  const registry = await CertificateRegistry.deploy();
  await registry.waitForDeployment();

  const registryAddress = await registry.getAddress();
  console.log(`✅ CertificateRegistry deployed at: ${registryAddress}`);

  // ── Grant issuer role to backend signer ────────────────────────────────────
  const signerAddress = process.env.SIGNER_ADDRESS || deployer.address;
  if (signerAddress !== deployer.address) {
    console.log(`\n🔑 Granting ISSUER role to backend signer: ${signerAddress}`);
    const tx = await registry.addIssuer(signerAddress);
    await tx.wait();
    console.log(`✅ ISSUER role granted. TX: ${tx.hash}`);
  }

  // ── Save deployment info ───────────────────────────────────────────────────
  const network = await ethers.provider.getNetwork();
  const deploymentInfo = {
    network:     network.name,
    chainId:     network.chainId.toString(),
    address:     registryAddress,
    deployer:    deployer.address,
    deployedAt:  new Date().toISOString(),
    blockNumber: await ethers.provider.getBlockNumber(),
  };

  const deploymentsDir = path.join(__dirname, "../deployments");
  if (!fs.existsSync(deploymentsDir)) fs.mkdirSync(deploymentsDir, { recursive: true });

  const deploymentFile = path.join(deploymentsDir, `${network.name}-deployment.json`);
  fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
  console.log(`\n📁 Deployment info saved to: ${deploymentFile}`);

  console.log(`\n🎉 Deployment complete!`);
  console.log(`\n👉 Add these to your .env:`);
  console.log(`   CERTIFICATE_REGISTRY_ADDRESS=${registryAddress}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
