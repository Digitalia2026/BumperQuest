// Conexión de billetera TON/GRAM mediante TON Connect.
(() => {
  const status = document.createElement('div');
  status.id = 'wallet-status';
  status.textContent = 'Billetera desconectada';
  status.setAttribute('aria-live', 'polite');

  const root = document.getElementById('ton-connect');
  if (!root) return;

  root.insertAdjacentElement('afterend', status);

  function initWallet() {
    if (!window.TON_CONNECT_UI || !window.TON_CONNECT_UI.TonConnectUI) {
      status.textContent = 'No se pudo cargar TON Connect';
      return;
    }

    try {
      const tonConnectUI = new window.TON_CONNECT_UI.TonConnectUI({
        manifestUrl: new URL(
          'tonconnect-manifest.json',
          window.location.href
        ).href,
        buttonRootId: 'ton-connect'
      });

      tonConnectUI.onStatusChange(wallet => {
        if (!wallet) {
          status.textContent = 'Billetera desconectada';
          return;
        }

        const raw = wallet.account.address;
        const shortAddress = raw.length > 16
          ? raw.slice(0, 6) + '…' + raw.slice(-6)
          : raw;

        status.textContent = 'Conectada: ' + shortAddress;
        status.title = raw;
      });

      window.bumperQuestWallet = tonConnectUI;

    } catch (error) {
      console.error('TON Connect:', error);
      status.textContent = 'Error al iniciar la billetera';
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWallet);
  } else {
    initWallet();
  }
})();
