const { app, BrowserWindow, ipcMain, Menu } = require("electron");
const path = require("path");

let mainWindow = null;

function toggleWindowFullscreen(win) {
  if (!win || win.isDestroyed()) return false;
  const entering = !win.isFullScreen();

  if (entering) {
    // Allow temporary resize so Windows transitions smoothly into fullscreen
    win.setResizable(true);
    win.setFullScreen(true);
  } else {
    win.setFullScreen(false);
    win.setContentSize(1280, 720);
    win.center();
    win.setResizable(false);
  }
  return entering;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    useContentSize: true,
    resizable: false,
    maximizable: false,
    fullscreenable: true,
    autoHideMenuBar: true,
    title: "Pen Fight",
    backgroundColor: "#261d17",
    icon: path.join(__dirname, "assets", "icon.ico"),
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  // Remove default Electron menu bar for a clean game window
  Menu.setApplicationMenu(null);

  mainWindow.loadFile(path.join(__dirname, "src", "index.html"));

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });

  // Handle F11 directly at the window level as well
  mainWindow.webContents.on("before-input-event", (event, input) => {
    if (input.type === "keyDown" && input.key === "F11") {
      event.preventDefault();
      toggleWindowFullscreen(mainWindow);
    }
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

ipcMain.handle("toggle-fullscreen", () => {
  return toggleWindowFullscreen(mainWindow);
});

ipcMain.handle("is-fullscreen", () => {
  return mainWindow ? mainWindow.isFullScreen() : false;
});

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
