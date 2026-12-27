import assert from 'node:assert/strict'
import test from 'node:test'
import resources from '../desktop/resources.cjs'

const { resolveAsset } = resources
const base = 'skylands://game/'
test('桌面离线根页面、试炼参数和打包资源解析到包内相对路径', () => {
  for (const path of ['', '?trial', 'index.html', 'index.html?trial=grove'])
    assert.equal(resolveAsset(base + path), 'index.html', path)
  for (const path of ['icon.png', 'assets/main-a23_x.css', 'assets/nature-v1.glb', 'assets/app.js'])
    assert.equal(resolveAsset(base + path), path, path)
})

test('桌面离线资源只允许指定来源与资源范围，不允许还原为合法路径的越界路径', () => {
  for (const url of [
    'file:///index.html','https://game/assets/app.js','skylands://other/index.html',
    'skylands://user@game/assets/app.js','skylands://game:9001/assets/app.js',
    ...['package.json','src/main.ts','assets/','../index.html','assets/../index.html',
        'assets/%2E%2e/index.html','assets/..%2findex.html','assets/%2e%2e%5cindex.html',
        'assets/..\\index.html','assets/%2findex.html','assets/app.js%00',
        'assets/%ZZ.js','other/file.js','desktop/resources.cjs'].map(path=>base+path),
  ]) assert.equal(resolveAsset(url), null, url)
})
