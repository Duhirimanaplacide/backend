const http = require('http');

const loginReq = http.request({
  hostname: 'localhost',
  port: 5000,
  path: '/api/auth/login',
  method: 'POST',
  headers: { 'Content-Type': 'application/json' }
}, (res) => {
  let data = '';
  res.on('data', c => data += c);
  res.on('end', () => {
    const { token } = JSON.parse(data);
    console.log('Token:', token.substring(0, 20) + '...');

    const msgReq = http.request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/messages',
      method: 'GET',
      headers: {
        'Authorization': 'Bearer ' + token
      }
    }, (msgRes) => {
      let msgData = '';
      msgRes.on('data', c => msgData += c);
      msgRes.on('end', () => console.log('GET Messages:', msgRes.statusCode, msgData.substring(0, 200)));
    });
    msgReq.end();
  });
});

loginReq.write(JSON.stringify({ username: 'admin', password: 'admin123' }));
loginReq.end();