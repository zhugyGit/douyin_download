import { useEffect, useState } from "react";
import { defaultSettings, getSettings, saveSettings, type ExtensionSettings } from "../shared/storage";

export default function App() {
  const [settings, setSettings] = useState<ExtensionSettings>(defaultSettings);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("正在读取当前配置...");

  useEffect(() => {
    void getSettings()
      .then((loaded) => {
        setSettings(loaded);
        setStatus("配置已加载，可以开始接入原插件逻辑。");
      })
      .catch(() => {
        setStatus("读取配置失败，已回退到默认值。");
      });
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setStatus("正在保存配置...");

    try {
      await saveSettings(settings);
      setStatus("保存成功。后续可以继续补齐真实下载参数和页面结构。");
    } catch {
      setStatus("保存失败，请检查扩展权限或存储状态。");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="page-shell">
      <section className="panel">
        <span className="eyebrow">MV3 Options</span>
        <h1 className="title">Douyin Download 二开控制台</h1>
        <p className="subtitle">
          当前先把 options 页作为主开发入口搭好，后面我们可以继续对照原扩展设置项逐个接入。
        </p>

        <div className="grid grid--two">
          <article className="card">
            <h3>开发目标</h3>
            <p>承接原插件的设置页结构、存储字段与交互逻辑，逐步替换成你自己的可维护代码。</p>
          </article>
          <article className="card">
            <h3>当前能力</h3>
            <p>已具备 popup、options、background、content script 和 `chrome.storage` 的基础联通能力。</p>
          </article>
        </div>

        <form className="form" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="downloadFolder">下载目录</label>
            <input
              id="downloadFolder"
              value={settings.downloadFolder}
              onChange={(event) => setSettings({ ...settings, downloadFolder: event.target.value })}
              placeholder="例如：douyin_download"
            />
          </div>

          <div className="field">
            <label htmlFor="filenameTemplate">文件名模板</label>
            <input
              id="filenameTemplate"
              value={settings.filenameTemplate}
              onChange={(event) => setSettings({ ...settings, filenameTemplate: event.target.value })}
              placeholder="{author}_{desc}_{id}"
            />
          </div>

          <div className="field">
            <label htmlFor="notes">开发备注</label>
            <textarea
              id="notes"
              value={settings.notes}
              onChange={(event) => setSettings({ ...settings, notes: event.target.value })}
              placeholder="这里可以记录你后续要对接的原扩展逻辑、接口或 DOM 结构。"
            />
          </div>

          <div className="actions">
            <button className="button" type="submit" disabled={saving}>
              {saving ? "保存中..." : "保存配置"}
            </button>
            <span className="status">{status}</span>
          </div>
        </form>
      </section>
    </main>
  );
}
