import "dotenv/config";
import { readFile } from "node:fs/promises";
import prisma from "@/lib/prisma";


// const args = process.argv.slice(2);

const currDriver = "upgt"; // args[0];
if (!currDriver) {
  throw new Error("must supply a driver name");
}

type ManConfig = {
  name?: string;
  hardwareStart?: string;
  listStart?: string;
  listEnd?: string;
  listIterator?: string;
  itemNextLine?: boolean;
}

const manConfig: Record<string, ManConfig> = {
  envy:
  {
    hardwareStart: "The following sound cards are currently supported:",
    listStart: "^\.Bl",
    itemNextLine: true,
    listIterator: ".It",
  },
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

const hardwareStart = manConfig[currDriver]?.hardwareStart ?? "HARDWARE";

const listIterator = manConfig[currDriver]?.listIterator ?? ".It ";
const itemNextLine = manConfig[currDriver]?.itemNextLine ?? false;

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
      if (line.match(new RegExp(hardwareStart))) {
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
	if (line.match(new RegExp(listIterator))) {
          if (itemNextLine) {
            continue;
          }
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

  const results = await prisma.devices.findMany({
    where: {
      drivers: {
        name: currDriver,
      },
    },
    select: {
      id: true,
      bus: true,
      name: true,
      product_id: true,
      vendors: {
        select: {
          name: true,
          usb_id: true,
          pci_id: true,
        },
      },
    },
  });

  const driverDevices = results.map((device) => ({
    id: device.id,
    bus: device.bus,
    vendor_id: device.bus === "USB"
      ? device.vendors.usb_id
      : device.vendors.pci_id,
    product_id: device.product_id,
    vendor_name: device.vendors.name,
    device_name: device.name,
  }));

  for (const device of driverDevices) {
    console.log(`VID:PID ${device.vendor_id}:${device.product_id}`);
  }
}

printDevices()
  .catch((error) => {
    console.error("Error:", error);
    process.exitCode = 1;
  });

