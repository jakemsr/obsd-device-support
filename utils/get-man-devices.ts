import { readFile } from "node:fs/promises";


const args = process.argv.slice(2);

const currDriver = args[0];
if (!currDriver) {
  throw new Error("must supply a driver name");
}

type ManConfig = {
  name?: string;
  listStart?: string;
  listEnd?: string;
  listIterator?: string;
}

const manConfig: Record<string, ManConfig> = {
  ral:
  {
    listStart: "^\.Bd -filled",
    listEnd: "^\.Ed",
    listIterator: "",
  },
  upgt:
  {
    name: "upgt",
    listIterator: ".It ",
  },
};


console.log("Current driver: " + currDriver);

const manHome = "/usr/share/man/man4";
const driverName = manConfig[currDriver]?.name;
const manPath = driverName ? `${manHome}/${driverName}.4` : `${manHome}/${currDriver}.4`;

const listIterator = manConfig[currDriver]?.listIterator ?? ".It ";

const listStart = manConfig[currDriver]?.listStart ?? "^\.Bl";
const listEnd = manConfig[currDriver]?.listEnd ?? "^\.El";


console.log("listIterator: " + listIterator);

async function readMan(filePath: string): Promise<string> {
  let text;
  try {
    text = await readFile(filePath, "utf8");
  } catch (error) {
    console.log((error as Error).message);
    throw error;
  }
  return text;
}

async function readDevices(): Promise<string[]> {
  const text = await readMan(manPath);
  const lines = text.split(/\r?\n/);

  const devices = [];

  let foundHardware = false;
  let foundListStart = false;
  for (const line of lines) {
    if (!foundHardware) {
      if (line.match(new RegExp("HARDWARE"))) {
        foundHardware = true;
      }
    } else {
      if (!foundListStart) {
        if (line.match(new RegExp(listStart))) {
          foundListStart = true;
        }
      } else {
        if (line.match(new RegExp(listEnd))) {
          break;
        }
        const device = line.replace(listIterator, "");
        devices.push(device);
      }
    }
  }

  return devices;
}

async function printDevices(): Promise<void> {
  const devices = await readDevices();
  for (const device of devices) {
    console.log(device);
  }
}

printDevices()
  .catch((error) => {
    console.error("Error:", error);
    process.exitCode = 1;
  });

