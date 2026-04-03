export function storeSession(token, user = {}) {
  localStorage.setItem('jwt_token', token);

  if (user.username) {
    localStorage.setItem('username', user.username);
  }

  if (user.walletAddress) {
    localStorage.setItem('wallet_address', user.walletAddress);
  } else {
    localStorage.removeItem('wallet_address');
  }
}

export function clearSession() {
  localStorage.removeItem('jwt_token');
  localStorage.removeItem('username');
  localStorage.removeItem('wallet_address');
}

export function getToken() {
  return localStorage.getItem('jwt_token');
}

export function getUsername() {
  return localStorage.getItem('username');
}
