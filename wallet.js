 (() => {
  const root = document.getElementById('ton-connect');
  if (!root) return;

  root.innerHTML = `
    <button id="connect-telegram-wallet"
      style="padding:14px 24px;border:0;border-radius:12px;
      background:#229ED9;color:white;font-size:17px;
      font-weight:bold;width:100%;cursor:pointer;">
      Conectar Wallet
    </button>
  `;

  const status = document.createElement('div');
  status.id = 'wallet-status';
  status.textContent = 'Wallet desconectada';
  status.style.textAlign = 'center';
  status.style.marginTop = '8px';
  root.appendChild(status);

  if (!window.TON_CONNECT_UI?.TonConnectUI) {
    status.textContent = 'Error cargando TON Connect';
    return;
  }

  const ui = new TON_CONNECT_UI.TonConnectUI({
    manifestUrl:
      'https://bumperquest.martinez-rosselyn2521.workers.dev/tonconnect-manifest.json'
  });

  ui.uiOptions = {
    actionsConfiguration: {
      twaReturnUrl: 'https://t.me/BumperQuestGameBot'
    }
  };

  ui.onStatusChange(wallet => {
    if (!wallet) {
      status.textContent = 'Wallet desconectada';
      return;
    }

    const address = wallet.account.address;

    status.textContent =
      'Wallet conectada: ' +
      address.slice(0, 6) + '...' + address.slice(-6);
  });

  document.getElementById('connect-telegram-wallet')
    .addEventListener('click', async () => {
      try {
        status.textContent = 'Abriendo Wallet...';
        await ui.openSingleWalletModal('telegram-wallet');
      } catch (error) {
        console.error('Error conectando Wallet:', error);
        status.textContent = 'No se pudo abrir la Wallet. Inténtalo de nuevo.';
      }
    });

  window.bumperQuestWallet = ui;
})();
