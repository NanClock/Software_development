# 本地优先架构

七个源码职责目录：styles 视觉变量；components 电脑视图；watch 模拟手表；state 状态与请求世代；core 无平台依赖计算；platform 数据库、文件及模型适配；demo 六类样本。入口 main.js 组装。

存储契约：openDatabase / all / put / transaction / deleteProfile / backup / restore。六类实体共有 id、profileId、timestamp（Unix毫秒）。Android 可用SQLite/Room替换适配器。文件契约 importFile(file, profileId, onProgress) 返回 valid/errors；CSV与JSON在Worker解析，256KB分片读取，单文件50MB上限。穿戴契约 on/emit 事件总线；真实设备需输出通过cleanRecords验证的时序记录。

本地服务器仅绑定127.0.0.1:4173，只提供静态页面，不接收健康资料。浏览器与站点端口决定数据隔离范围。运行无需联网/CDN。密钥保存在当前浏览器localStorage，不在六表健康备份内。备份校验和不是加密；应妥善保管文件。

模型请求仅组装授权字段，但用户主动发送的自由文本仍会发送。接口需支持CORS，默认超时6秒、最高30秒。切档取消请求并更新单调世代；旧结果不能写入新档案。
