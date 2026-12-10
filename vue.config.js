const { defineConfig } = require('@vue/cli-service')
const pxtorem = require('postcss-pxtorem')
const path = require('path')
const v = require('./package.json')

function resolve(dir) {
  return path.join(__dirname, dir)
}

const _isProd = process.env.VUE_APP_ENV === 'prod'
const _proxyTarget = process.env.VUE_APP_PROXY_TARGET || 'https://api.ququ.bid'

module.exports = defineConfig({
  transpileDependencies: true,
  publicPath: _isProd || process.env.VUE_APP_ENV === 'test' ? './' : '/',
  assetsDir: `${v.version}`,
  lintOnSave: process.env.VUE_APP_ENV === 'development',
  productionSourceMap: !_isProd,
  filenameHashing: _isProd,
  devServer: {
    port: 8078,
    open: false,
    proxy: {
      '/api': {
        target: _proxyTarget,
        changeOrigin: true,
        secure: _proxyTarget.startsWith('https'),
        pathRewrite: { '^/api': '' }
      }
    }
  },
  css: {
    loaderOptions: {
      postcss: {
        postcssOptions: {
          plugins: [
            pxtorem({
              // design draft 750px => rootValue 75
              // Vant 4 is designed on 375px, so use 37.5 for vant files to keep its size correct
              rootValue({ file }) {
                return file && file.indexOf('vant') > -1 ? 37.5 : 75
              },
              propList: ['*'],
              exclude: false,
              mediaQuery: false,
              minPixelValue: 2
            })
          ]
        }
      }
    }
  },
  configureWebpack: {
    resolve: {
      alias: {
        '@': resolve('src')
      }
    }
  },
  chainWebpack: (config) => {
    config.module
      .rule('mjs$')
      .test(/\.mjs$/)
      .include.add(/node_modules/)
      .end()
      .type('javascript/auto')
    config.plugin('define').tap((definitions) => {
      Object.assign(definitions[0], {
        __VUE_OPTIONS_API__: 'true',
        __VUE_PROD_DEVTOOLS__: 'false',
        __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false'
      })
      return definitions
    })
  }
})
