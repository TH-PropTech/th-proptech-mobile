const path = require('path')
const { getDefaultConfig } = require('expo/metro-config')
const { withNativeWind } = require('nativewind/metro')

const config = getDefaultConfig(__dirname)

// Metro mặc định spawn (số nhân CPU - 1) worker, mỗi worker vài trăm MB RAM.
// Giới hạn lại để máy dev không bị ngốn RAM/CPU. Override: METRO_MAX_WORKERS=4
config.maxWorkers = Number(process.env.METRO_MAX_WORKERS) || 2

// Không cho Metro crawl/watch các thư mục không liên quan tới bundle.
const ignoredDirs = ['dist', 'docs', 'coverage', '.git', '.husky', '.github']
const escape = p =>
  p
    .split(/[/\\]/)
    .map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('[/\\\\]')
const extraBlockList = ignoredDirs.map(
  dir => new RegExp(`^${escape(path.resolve(__dirname, dir))}[/\\\\].*$`)
)
const currentBlockList = config.resolver.blockList
config.resolver.blockList = [
  ...(Array.isArray(currentBlockList)
    ? currentBlockList
    : currentBlockList
      ? [currentBlockList]
      : []),
  ...extraBlockList,
]

module.exports = withNativeWind(config, { input: './global.css' })
