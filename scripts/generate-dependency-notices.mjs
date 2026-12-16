import { readFile, writeFile, readdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const lock = JSON.parse(await readFile(resolve(root, 'package-lock.json'), 'utf8'));
const runtime = Object.entries(lock.packages)
  .filter(([path, pkg]) => path && !pkg.dev)
  .sort(([a], [b]) => a.localeCompare(b));

let output = '# 第三方运行依赖声明\n\n';
output += '本文件由 `npm run notices` 根据锁文件与已安装的运行依赖生成。第三方许可保留原样；本文件不为本项目代码或人物插画授予许可。开发工具依赖另见 `package-lock.json`。\n\n';
output += '| 包 | 锁定版本 | 声明许可 |\n| --- | --- | --- |\n';
for (const [path, pkg] of runtime) {
  const name = path.split('node_modules/').at(-1);
  output += `| ${name} | ${pkg.version} | ${pkg.license ?? '锁文件未声明'} |\n`;
}

let licenseFiles = 0;
for (const [path, pkg] of runtime) {
  const name = path.split('node_modules/').at(-1);
  const dir = resolve(root, path);
  const entries = await readdir(dir, { withFileTypes: true });
  const notices = entries.filter((entry) => entry.isFile() && /^(licen[cs]e|copying|notice)([.-].*)?$/i.test(entry.name));
  if (notices.length === 0) throw new Error(`未找到 ${name} 的许可文件，请人工核对。`);
  output += `\n## ${name} ${pkg.version}\n`;
  for (const entry of notices.sort((a, b) => a.name.localeCompare(b.name))) {
    const body = (await readFile(resolve(dir, entry.name), 'utf8')).replace(/\r\n/g, '\n');
    output += `\n来源文件：\`${path}/${entry.name}\`\n\n\`\`\`text\n${body.trimEnd()}\n\`\`\`\n`;
    licenseFiles += 1;
  }
}
await writeFile(resolve(root, 'THIRD_PARTY_NOTICES.md'), output, 'utf8');
console.log(`Generated notices for ${runtime.length} runtime packages (${licenseFiles} license/notice files).`);
