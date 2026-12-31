const path = require('path');
const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const { VueLoaderPlugin } = require('vue-loader');

/**
 * 自有服务域名构建时注入（「域名注入」改造点）：
 * - 上架插件中心后由飞书官方托管构建（不执行自定义命令），生产构建默认值即上架产物指向；
 * - 本环境变量决定 BFF / 绑定桥页 / 规则配置页三个地址，一份产物对应一个环境；
 * - 默认值按构建模式区分：npm run build（NODE_ENV=production）→ 生产域名；npm run start → dev 域名；
 *   显式传入 FDD_ORIGIN 时始终优先，示例：FDD_ORIGIN=https://dev-cloud.fadada.com npm run build
 */
const DEFAULT_ORIGIN = process.env.NODE_ENV === 'production'
  ? 'https://cloud.fadada.com'
  : 'https://dev-cloud.fadada.com';
const FDD_ORIGIN = process.env.FDD_ORIGIN || DEFAULT_ORIGIN;

module.exports = {
  mode: process.env.NODE_ENV === 'production' ? 'production' : 'development',
  entry: './src/main.js',
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'js/[name].[contenthash:8].js',
    // 相对路径：官方托管部署的静态目录不确定，产物须自解析资源地址
    publicPath: './',
    clean: true
  },
  resolve: {
    extensions: ['.js', '.vue']
  },
  module: {
    rules: [
      { test: /\.vue$/, loader: 'vue-loader' },
      { test: /\.css$/, use: ['style-loader', 'css-loader'] },
      {
        test: /\.(png|svg)$/,
        type: 'asset/resource',
        generator: { filename: 'assets/[name].[hash:8][ext]' }
      }
    ]
  },
  plugins: [
    new VueLoaderPlugin(),
    new HtmlWebpackPlugin({ template: './index.html' }),
    new webpack.DefinePlugin({
      'process.env.FDD_ORIGIN': JSON.stringify(FDD_ORIGIN)
    })
  ],
  devServer: {
    port: 8080,
    // 相对 publicPath 会让 devMiddleware 不在根路径提供产物（根路径 404），此处显式改回 /
    devMiddleware: { publicPath: '/' },
    client: {
      // 相对 publicPath 会引发多个无实际影响的资产路径警告，若弹浮层会遮挡插件界面，仅错误时弹
      overlay: { errors: true, warnings: false }
    },
    // 允许飞书页面 iframe 跨域加载本调试服务（边栏插件为 URL iframe 形态）
    headers: { 'Access-Control-Allow-Origin': '*' }
  }
};
