// jab main process start hota hai to console mein message show karega
console.log('main process working');

// electron module ko import kar rahe hain
const electron = require('electron');

// electron app ka object le rahe hain (ye poore app ko control karta hai)
const app = electron.app;

// BrowserWindow class le rahe hain (ye window banane ke kaam aati hai)
const BrowserWindow = electron.BrowserWindow;

// path aur url modules import kar rahe hain (ye file ka path aur url handle karte hain)
const path = require('path');
const url = require('url');

// ye variable hamari window ko store karega
let win;

// ye function ek nayi window banata hai
function createWindow() {
  // nayi BrowserWindow banayi
  win = new BrowserWindow();

  // window mein index.html file load kar rahe hain
  win.loadURL(url.format({
    pathname: path.join(__dirname, 'index.html'), // yahan se file ka exact path milta hai
    protocol: 'file', // file protocol use kar rahe hain kyunki local file load karni hai
    slashes: true // ye url ko sahi format mein banata hai
  }));
  // 👇 Ye line web tools (inspect tools) khol degi
  win.webContents.openDevTools();
  // jab window band hoti hai to ye event chalta hai
  win.on('closed', () => {
    win = null; // window ka reference hatate hain (memory free karne ke liye)
  });
}

// jab app ready ho jata hai to ye function window banata hai
app.on('ready', createWindow);
