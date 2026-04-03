const crypto = require('crypto');
const { verifyMessage } = require('ethers');
const jwt = require('jsonwebtoken');
const User = require('../../models/userModel');

const JWT_SECRET = process.env.JWT_SECRET;

const challengeStore = new Map();
const CHALLENGE_TTL_MS = 5 * 60 * 1000;

function ensureEthereumAddress(walletAddress) {
    if (!walletAddress || !/^0x[a-fA-F0-9]{40}$/.test(walletAddress)) {
        throw new Error('A valid Ethereum wallet address is required');
    }
}

function buildWalletProfile(walletAddress) {
    const shortAddress = walletAddress.slice(2, 8).toLowerCase();

    return {
        username: `wallet_${shortAddress}`,
        password: null,
        email: null,
        walletAddress: walletAddress.toLowerCase(),
        riskAversion: 5,
        volatilityTolerance: 5,
        growthFocus: 5,
        cryptoExperience: 5,
        innovationTrust: 5,
        impactInterest: 5,
        diversification: 5,
        holdingPatience: 5,
        monitoringFrequency: 5,
        adviceOpenness: 5
    };
}

function signToken(user) {
    return jwt.sign(
        {
            username: user.username,
            walletAddress: user.walletAddress || null
        },
        JWT_SECRET,
        { expiresIn: '1h' }
    );
}

function createChallenge(walletAddress) {
    ensureEthereumAddress(walletAddress);

    const nonce = crypto.randomBytes(16).toString('hex');
    const issuedAt = new Date().toISOString();
    const normalizedAddress = walletAddress.toLowerCase();
    const message = [
        'Sign in to Banker Expert',
        `Wallet: ${normalizedAddress}`,
        `Nonce: ${nonce}`,
        `Issued At: ${issuedAt}`
    ].join('\n');

    challengeStore.set(normalizedAddress, {
        nonce,
        message,
        expiresAt: Date.now() + CHALLENGE_TTL_MS
    });

    return {
        walletAddress: normalizedAddress,
        message,
        nonce,
        expiresAt: new Date(Date.now() + CHALLENGE_TTL_MS).toISOString()
    };
}

async function verifyChallenge(walletAddress, signature) {
    ensureEthereumAddress(walletAddress);

    if (!signature) {
        throw new Error('Signature is required');
    }

    const normalizedAddress = walletAddress.toLowerCase();
    const challenge = challengeStore.get(normalizedAddress);

    if (!challenge || challenge.expiresAt < Date.now()) {
        challengeStore.delete(normalizedAddress);
        throw new Error('Wallet sign-in challenge expired');
    }

    const recoveredAddress = verifyMessage(challenge.message, signature).toLowerCase();
    if (recoveredAddress !== normalizedAddress) {
        throw new Error('Wallet signature verification failed');
    }

    challengeStore.delete(normalizedAddress);

    let user = await User.findOne({ walletAddress: normalizedAddress });

    if (!user) {
        const baseProfile = buildWalletProfile(normalizedAddress);
        let candidateUsername = baseProfile.username;
        let suffix = 1;

        while (await User.findOne({ username: candidateUsername })) {
            candidateUsername = `${baseProfile.username}_${suffix}`;
            suffix += 1;
        }

        user = new User({
            ...baseProfile,
            username: candidateUsername
        });
        await user.save();
    }

    return {
        token: signToken(user),
        user: {
            username: user.username,
            walletAddress: user.walletAddress,
            email: user.email || null
        }
    };
}

module.exports = {
    createChallenge,
    verifyChallenge
};
