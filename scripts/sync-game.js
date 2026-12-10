// Copies the game from ../Lanternfall into web/, the folder the desktop app ships.
// The game files are shared with the claude.ai version; only index.html gains the two scripts
// that give the app its own online play.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const game = path.join(root, '..', 'Lanternfall');
const web = path.join(root, 'web');
fs.mkdirSync(web, { recursive: true });
// game.js is built from ../Lanternfall/src
require('child_process').execFileSync(process.execPath, [path.join(game, 'build.js')], { stdio: 'inherit' });

let html = fs.readFileSync(path.join(game, 'index.html'), 'utf8');
const tag = '<script src="game.js"></script>';
if (!html.includes(tag)) throw new Error('index.html no longer loads game.js the expected way: update scripts/sync-game.js');
html = html.replace(tag, '<script src="peerjs.min.js"></script>\n<script src="netpeer.js"></script>\n' + tag);
fs.writeFileSync(path.join(web, 'index.html'), html);
fs.copyFileSync(path.join(game, 'game.js'), path.join(web, 'game.js'));
fs.copyFileSync(path.join(root, 'src', 'netpeer.js'), path.join(web, 'netpeer.js'));
fs.copyFileSync(require.resolve('peerjs/dist/peerjs.min.js'), path.join(web, 'peerjs.min.js'));
const icon = path.join(root, 'build', 'icon.png');
if (fs.existsSync(icon)) fs.copyFileSync(icon, path.join(web, 'icon.png'));
console.log('Game files copied into web/.');
