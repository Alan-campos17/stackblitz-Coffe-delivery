// Páginas admin exigem login: sem sessão guardada, manda para a tela de login da loja.
if (!Object.keys(localStorage).some((k) => /^sb-.*-auth-token$/.test(k))) location.replace('loja-admin.html');
