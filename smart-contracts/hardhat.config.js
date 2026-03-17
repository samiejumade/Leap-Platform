require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config({ path: "../.env" });

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    // Local development
    hardhat: {
      chainId: 1337,
    },
    // Hyperledger Besu local network
    besu: {
      url: process.env.BESU_RPC_URL || "http://localhost:8545",
      chainId: parseInt(process.env.BESU_CHAIN_ID || "1337"),
      accounts: process.env.SIGNER_PRIVATE_KEY
        ? [process.env.SIGNER_PRIVATE_KEY]
        : [],
      gasPrice: 0, // Free gas on private Besu network
    },
    // Besu staging
    besu_staging: {
      url: process.env.BESU_STAGING_RPC_URL || "http://staging-besu:8545",
      chainId: parseInt(process.env.BESU_CHAIN_ID || "1337"),
      accounts: process.env.SIGNER_PRIVATE_KEY
        ? [process.env.SIGNER_PRIVATE_KEY]
        : [],
      gasPrice: 0,
    },
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
  gasReporter: {
    enabled: process.env.REPORT_GAS !== undefined,
    currency: "USD",
  },
};
