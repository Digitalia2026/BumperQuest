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

  const button = document.getElementById('connect-telegram-wallet');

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

  let connected = false;

  const syncButton = () => {
    button.textContent = connected ? 'Desconectar Wallet' : 'Conectar Wallet';
  };

  ui.onStatusChange(wallet => {
    connected = !!wallet;
    syncButton();

    if (!wallet) {
      status.textContent = 'Wallet desconectada';
      return;
    }

    const address = wallet.account.address;

    status.textContent =
      'Wallet conectada: ' +
      address.slice(0, 6) + '...' + address.slice(-6);
  });

  button.addEventListener('click', async () => {
    try {
      if (connected) {
        await ui.disconnect();
        status.textContent = 'Wallet desconectada';
        return;
      }
      status.textContent = 'Abriendo Wallet...';
      await ui.openSingleWalletModal('telegram-wallet');
      connected = !!ui.connected;
      syncButton();
    } catch (error) {
      console.error('Error con la Wallet:', error);
      status.textContent = 'No se pudo completar la acción. Inténtalo de nuevo.';
    }
  });

  window.bumperQuestWallet = ui;
})();
