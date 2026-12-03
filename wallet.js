
(() => {
  const root = document.getElementById('ton-connect');
  if (!root) return;

  const status = document.createElement('div');
  status.id = 'wallet-status';
  status.textContent = 'Billetera desconectada';
  root.insertAdjacentElement('afterend', status);

  function initWallet() {
    if (!window.TON_CONNECT_UI?.TonConnectUI) {
      status.textContent = 'Error cargando TON Connect';
      return;
    }

    const tonConnectUI = new TON_CONNECT_UI.TonConnectUI({
      manifestUrl: 'https://bumperquest.martinez-rosselyn2521.workers.dev/tonconnect-manifest.json',
      buttonRootId: 'ton-connect'
    });

    tonConnectUI.uiOptions = {
      actionsConfiguration: {
        twaReturnUrl: 'https://t.me/BumperQuestGameBot'
      },
      uiPreferences: {
        withSecondaryButton: true
      }
    };

    tonConnectUI.onStatusChange(wallet => {
      if (!wallet) {
        status.textContent = 'Billetera desconectada';
        return;
      }

      const address = wallet.account.address;
      status.textContent = 'Conectada: ' +
        address.slice(0, 6) + '...' + address.slice(-6);
    });

    window.bumperQuestWallet = tonConnectUI;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWallet);
  } else {
    initWallet();
  }
})();
