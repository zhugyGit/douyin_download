import { cp, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const rootDir = process.cwd();
const releaseDir = path.join(rootDir, "release");

async function main() {
  const pkg = JSON.parse(await readFile(path.join(rootDir, "package.json"), "utf8"));
  const version = pkg.version;
  const baseName = `douyin-download-v${version}`;

  await rm(releaseDir, { recursive: true, force: true });
  await mkdir(releaseDir, { recursive: true });

  const tempDir = await mkdtemp(path.join(os.tmpdir(), "douyin-download-package-"));

  try {
    const distStageName = `${baseName}-dist`;
    const distStageDir = path.join(tempDir, distStageName);

    await cp(path.join(rootDir, "dist"), distStageDir, { recursive: true });

    await zipDirectory(tempDir, distStageName, path.join(releaseDir, `${distStageName}.zip`));

    console.log("Created release artifacts:");
    console.log(`- ${path.join("release", `${distStageName}.zip`)}`);
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
}

function zipDirectory(cwd, sourceName, outFile) {
  return new Promise((resolve, reject) => {
    const child = spawn("zip", ["-qr", outFile, sourceName], { cwd, stdio: "inherit" });

    child.on("error", (error) => {
      reject(new Error(`Failed to run zip command: ${error.message}`));
    });

    child.on("exit", (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(`zip command exited with code ${code}`));
    });
  });
}

await main();
