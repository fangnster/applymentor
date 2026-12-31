# Test and package ApplyMentor Community Edition

[Project overview](../README.md) · [Local setup](local.md) · [中文测试说明](#测试与打包)

Run the checks against a local build. Keep sample jobs and candidate details fictional. Do not send messages, contact employers or submit real applications during a walkthrough.

## Try both workflows

| Workspace | Local route after startup | Check |
| --- | --- | --- |
| Job search | `http://127.0.0.1:8765/?lang=en#/web-seeker` | Save a posting, edit a copy of the résumé, record a follow-up and reopen the role. |
| Recruiting | `http://127.0.0.1:8765/?lang=en#/web-recruit` | Add a public source, note an open question and save a draft with a follow-up date. |

Repeat in Chinese using `?lang=zh`. Check the original record before and after restoring an export into an empty browser profile. Ensure that a failed search leaves saved work intact.

## Build and test

Use Node.js 22.13+ and a Python 3.11+ environment with the dependencies from `requirements.txt`. In the project directory, run the following commands.

```sh
npm ci
npm test
npm run build
python -m pytest -q
npx playwright install chromium
npm run e2e
python scripts/release.py
```

See [automated checks](https://github.com/fangnster/applymentor/actions/workflows/ci.yml) and [contributing](../CONTRIBUTING.md). The local server is for a trusted computer. Keep it on loopback.

## Source archive

The [file list](../scripts/release-files.txt) defines the source archive. For an extra private check, create a UTF-8 file with one term per line outside the repository.

```sh
python scripts/release.py --deny-file ../private-terms.txt --archive ../ApplyMentor.zip
```

Review the archive, commit history, screenshots, metadata and every frame of recorded material. Keep credentials, personal material, local databases, logs and private checks outside the archive. Preserve the MIT license and third-party notices.

## 测试与打包

[社区版中文首页](../README.zh-CN.md) · [本机安装](setup.zh-CN.md)

1. 在可信的个人电脑上完成安装，使用虚构的职位和经历。按上方命令先构建，再运行 Python 和浏览器测试。
2. 打开 `http://127.0.0.1:8765/?lang=zh#/web-seeker`，保存职位、编辑简历副本、记录跟进日期，再重新打开。
3. 打开 `http://127.0.0.1:8765/?lang=zh#/web-recruit`，核对出处、加入名单、保存联系草稿和跟进日期。测试过程不向他人发消息。
4. 在空白浏览器环境恢复备份，核对记录。切换英文再走一遍。检查断网时已保存的资料能否保留。
5. 打包前对照[源码清单](../scripts/release-files.txt)检查历史、附件、截图、媒体内容和元数据。私密词表和源码包都放在仓库外。保留 MIT 许可及第三方声明。
