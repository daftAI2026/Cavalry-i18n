/**
 * [INPUT]: Cavalry 2.8.2 官方源及 2.8.1 已审三语，按源文和语境逐键复核。
 * [OUTPUT]: 两个新增 API 和 getOutFrame 的说明，保留官方签名。
 * [POS]: 构建期显示增量，保留模型、脚本标识和官方参数，不作为实屏证据。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
'use strict';
module.exports = {
  "provenance": {
    "cavalryVersion": "2.8.2"
  },
  "removedKeys": [],
  "entries": [
    {
      "key": "api_function_metadata.json#/getKeyframeVelocity/description",
      "source": "Returns the `leftSpeed`, `rightSpeed`, `leftInfluence` and `rightInfluence` set on a keyframe. Values that are not set are left out.",
      "notes": [
        "Script help; preserve API identifiers and signatures."
      ],
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "返回关键帧上设置的 `leftSpeed`、`rightSpeed`、`leftInfluence` 和 `rightInfluence`。未设置的值会被省略。"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "傳回關鍵幀上設定的 `leftSpeed`、`rightSpeed`、`leftInfluence` 和 `rightInfluence`。未設定的值會省略。"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "キーフレームに設定された `leftSpeed`、`rightSpeed`、`leftInfluence`、`rightInfluence` を返します。未設定の値は省略されます。"
        }
      }
    },
    {
      "key": "api_function_metadata.json#/getOutFrame/description",
      "source": "Retrieves the out-frame of a specified layer: the first frame after its last visible frame, so one more than the frame given to setOutFrame. A layer with no visibility keys returns the composition's end frame.",
      "notes": [
        "Script help; preserve API identifiers and signatures."
      ],
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "获取指定图层的出点帧，即最后一个可见帧的下一帧，比传给 setOutFrame 的帧号大 1。如果图层没有可见性关键帧，则返回合成的结束帧。"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "取得指定圖層的出點影格，也就是最後一個可見影格的下一格，比傳給 setOutFrame 的影格編號大 1。若圖層沒有可見度關鍵幀，則傳回合成的結束影格。"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "指定したレイヤーのアウトフレームを取得します。最後に表示されるフレームの次のフレームで、setOutFrame に渡したフレーム番号に 1 を加えた値です。レイヤーに表示のキーフレームがない場合は、コンポジションの終了フレームを返します。"
        }
      }
    },
    {
      "key": "api_function_metadata.json#/getPaletteFromFile/description",
      "source": "Reads a .pal, .ase or .theme palette file without importing it. Returns the getPalette object minus scope, or null if it can't be read or is empty.",
      "notes": [
        "Script help; preserve API identifiers and signatures."
      ],
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "读取 .pal、.ase 或 .theme 调色板文件，但不导入。返回与 getPalette 相同的对象，省略 scope 字段。文件无法读取或为空时返回 null。"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "讀取 .pal、.ase 或 .theme 調色盤檔案，但不匯入。傳回與 getPalette 相同的物件，省略 scope 欄位。檔案無法讀取或為空時傳回 null。"
        },
        "ja_JP": {
          "decision": "translate",
          "text": ".pal、.ase、.theme の各パレットファイルを読み込み、インポートは行いません。getPalette の戻り値から scope を除いたオブジェクトを返します。ファイルが読み取れない場合や空の場合は null を返します。"
        }
      }
    }
  ]
};
