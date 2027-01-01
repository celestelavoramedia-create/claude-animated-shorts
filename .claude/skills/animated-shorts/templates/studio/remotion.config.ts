import fs from "node:fs";
import { Config } from "@remotion/cli/config";
// Cloud containers ship Chromium here; elsewhere Remotion downloads its own browser.
const chrome = process.env.CHROME_PATH ?? "/opt/pw-browsers/chromium";
if (fs.existsSync(chrome)) Config.setBrowserExecutable(chrome);
Config.setChromiumOpenGlRenderer("angle");
Config.setChromeMode("chrome-for-testing");
Config.setDelayRenderTimeoutInMilliseconds(180000);
