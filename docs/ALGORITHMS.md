# 算法与界面口径（本次改版）

压力参考指数：本产品自定义规则，不是经过验证的心理压力测量。心率、睡眠不足、步数负担分别以0.4/0.5/0.1加权；缺项剔除并重新归一化。心率分项clamp((HR−60)×2)；睡眠分项clamp((参考下限−睡眠小时)×25)；步数低于1500记20、超过20000记35、其余记5。0–25显示放松，26–50平稳，51–75提醒休息，76–100优先放松；仅三项都有且低区间显示Perfect Day。阈值属于界面规则，不是临床界值。

不能把这个指数说成Garmin压力或由心率算出HRV。Garmin资料说明其估计依赖HRV/心率等信息：[官方压力追踪说明](https://www.garmin.com/en-US/garmin-technology/health-science/stress-tracking/)。当前输入没有逐搏间期，因此不计算RMSSD，也不声称复现厂商算法。

BMI=W/H²；成人体脂粗估采用Deurenberg：1.20×BMI+0.23×年龄−10.8×性别−5.4（男=1、女=0）。公式来源：[研究回顾](https://pmc.ncbi.nlm.nih.gov/articles/PMC8980724/)。不把估算值存为实测体脂，不用估算值作健康诊断。20岁以下仅显示BMI，不套用成人体脂公式或成人胖瘦分级。

体型标签明确依据成人BMI，而不是把粗估体脂当成诊断：<18.5偏瘦、18.5–<25适宜、25–<30偏高、≥30较高。采用[CDC成人分级](https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html)，不混用中国成人阈值；青少年须依据年龄、性别百分位。这里是筛查描述，不能判断个人整体健康或肌肉量。

睡眠参考依据[CDC睡眠建议](https://www.cdc.gov/sleep/about/index.html)：青少年至少8小时，成人至少7小时；本产品的6–12岁档案建议9小时起。个性建议最多三项，先处理睡眠不足/高压力，再处理成人BMI偏高/偏低和活动不足。运动仅建议舒适轻量活动，身体不适时停止。体型较高时建议规律三餐、减少含糖饮料及逐步活动，参考[CDC健康体重与生活习惯](https://www.cdc.gov/healthy-weight-growth/losing-weight/index.html)。

DeepSeek按[官方API文档](https://api-docs.deepseek.com/)预设官方/chat/completions与当前文档提供的deepseek-flash。真实服务验证需要用户仅在本机密码框输入密钥。未验证前不能声称真实联网问答已经通过。
