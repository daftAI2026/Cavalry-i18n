/**
 * [INPUT]: Cavalry 2.8.2 官方源及 2.8.1 已审三语，按源文和语境逐键复核。
 * [OUTPUT]: 25 条三语增补和 8 条旧键删除。Canva AI 由官方 DNT 规则保留。
 * [POS]: 构建期显示增量，保留模型、脚本标识和官方参数，不作为实屏证据。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
'use strict';
module.exports = {
  "provenance": {
    "cavalryVersion": "2.8.2",
    "targetSha256": "ee5f36b2769ff778dec8d5cbe41629dc86d8d18f664b15f0c955bf146c9ec32d"
  },
  "entries": [
    {
      "catalogId": "Definitions/Translation/appStrings",
      "fieldPath": [
        "assets.log.unsupportedFileType"
      ],
      "source": "Cannot import .{0} files: {1}",
      "notes": [
        "Error shown when a file's type is one that cannot be brought into the project.",
        "placeholder0 - the file extension, without the dot.",
        "placeholder1 - the file path.",
        "Example - \"Cannot import .ogg files: /Users/x/music.ogg\""
      ],
      "key": "assets.log.unsupportedFileType",
      "vendorJapanese": "Cannot import .{0} files: {1}",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "无法导入 .{0} 文件：{1}"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "無法匯入 .{0} 檔案：{1}"
        },
        "ja_JP": {
          "decision": "translate",
          "text": ".{0} ファイルを読み込めません：{1}"
        }
      }
    },
    {
      "catalogId": "Definitions/Translation/appStrings",
      "fieldPath": [
        "delete.log.onlyOwnComposition"
      ],
      "source": "Error: You cannot delete the last Composition of this Scene. Compositions from a Reference don’t count.",
      "notes": [
        "\"Composition\" refers to a self-contained animated canvas (with its own resolution, frame rate and playback range) within the project, not a musical or written composition.",
        "\"Scene\" is the project file the user is editing.",
        "\"Reference\" is another scene file linked into this one, whose Compositions can be used but are not stored in this Scene."
      ],
      "key": "delete.log.onlyOwnComposition",
      "vendorJapanese": "Error: You cannot delete the last Composition of this Scene. Compositions from a Reference don’t count.",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "错误：无法删除此场景中的最后一个合成。引用场景中的合成不计在内。"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "錯誤：無法刪除此場景中的最後一個合成。參照場景中的合成不計在內。"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "エラー：このシーンの最後のコンポジションは削除できません。参照先のシーンのコンポジションは数に含まれません。"
        }
      }
    },
    {
      "catalogId": "Definitions/Translation/appStrings",
      "fieldPath": [
        "projectAssets.subtitle.count"
      ],
      "source": "{0, plural, one {# subtitle} other {# subtitles}}",
      "notes": [
        "Tag shown beside an imported subtitle file; a subtitle is one timed caption in the file.",
        "placeholder0 - the number of timed captions in the file.",
        "Example - \"42 subtitles\""
      ],
      "key": "projectAssets.subtitle.count",
      "vendorJapanese": "{0, plural, one {# subtitle} other {# subtitles}}",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "{0, plural, one {# 条字幕} other {# 条字幕}}"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "{0, plural, one {# 條字幕} other {# 條字幕}}"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "{0, plural, one {字幕 # 件} other {字幕 # 件}}"
        }
      }
    },
    {
      "catalogId": "Definitions/Translation/appStrings",
      "fieldPath": [
        "subtitle.log.readAsWindows1252"
      ],
      "source": "Subtitle Asset: {0} is not UTF-8, so it was read as Windows-1252. Some characters may be wrong.",
      "notes": [
        "\"UTF-8\" and \"Windows-1252\" are the names of two text encodings, the ways a file stores its characters as bytes.",
        "placeholder0 - the file path of the subtitle file.",
        "Example - \"Subtitle Asset: /Users/me/subs.srt is not UTF-8, so it was read as Windows-1252. Some characters may be wrong.\""
      ],
      "key": "subtitle.log.readAsWindows1252",
      "vendorJapanese": "Subtitle Asset: {0} is not UTF-8, so it was read as Windows-1252. Some characters may be wrong.",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "字幕素材：{0} 不是 UTF-8 编码，已按 Windows-1252 读取。部分字符可能显示有误。"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "字幕素材：{0} 並非 UTF-8 編碼，已使用 Windows-1252 讀取。部分字元可能顯示有誤。"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "字幕アセット：{0} は UTF-8 ではないため、Windows-1252 として読み込みました。一部の文字が正しく表示されない可能性があります。"
        }
      }
    },
    {
      "catalogId": "Definitions/Translation/nodeStrings",
      "fieldPath": [
        "attributes",
        "timeOffset",
        "tooltip"
      ],
      "source": "Offset subtitle timings by a number of seconds.",
      "notes": [
        "\"Offset\" here is used as a verb meaning to shift the subtitle timings forward or backward by a number of seconds."
      ],
      "owner": "subtitle",
      "key": "attrInfo:subtitle.timeOffset",
      "vendorJapanese": "Offset subtitle timings by a number of seconds.",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "按指定秒数前移或后移字幕时间。"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "依指定秒數提前或延後字幕時間。"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "字幕の時刻を指定した秒数だけ前後にずらします。"
        }
      }
    },
    {
      "catalogId": "Definitions/Translation/nodeStrings",
      "fieldPath": [
        "attributes",
        "asset"
      ],
      "source": "Subtitle File",
      "notes": [
        "As in \"Subtitle File\" — the imported file containing subtitle text and timing."
      ],
      "owner": "subtitle",
      "key": "nodeAttr:subtitle.asset",
      "vendorJapanese": "Subtitle File",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "字幕文件"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "字幕檔案"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "字幕ファイル"
        }
      }
    },
    {
      "catalogId": "Definitions/Translation/nodeStrings",
      "fieldPath": [
        "attributes",
        "out"
      ],
      "source": "Output",
      "notes": [
        "As in \"Output\" — the connection point where this node passes its extracted value to other attributes."
      ],
      "owner": "subtitle",
      "key": "nodeAttr:subtitle.out",
      "vendorJapanese": "Output",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "输出"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "輸出"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "出力"
        }
      }
    },
    {
      "catalogId": "Definitions/Translation/nodeStrings",
      "fieldPath": [
        "attributes",
        "subtitleCount"
      ],
      "source": "Subtitle Count",
      "notes": [
        "As in \"Subtitle Count\" — the total number of subtitle entries detected in the loaded file."
      ],
      "owner": "subtitle",
      "key": "nodeAttr:subtitle.subtitleCount",
      "vendorJapanese": "Subtitle Count",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "字幕数量"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "字幕數量"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "字幕数"
        }
      }
    },
    {
      "catalogId": "Definitions/Translation/nodeStrings",
      "fieldPath": [
        "attributes",
        "subtitleHelp"
      ],
      "source": "Extract data by connecting the <b>Output</b> to different attribute types:<br>• text → <i>string</i><br>• color (VTT) → <i>color</i><br>• position/line (VTT) → <i>position</i><br>• align (VTT) → <i>text alignment</i><br>• subtitle index → <i>integer</i>",
      "notes": [
        "\"Output\" here is the connection point through which the extracted subtitle data is passed to other attribute types."
      ],
      "owner": "subtitle",
      "key": "nodeAttr:subtitle.subtitleHelp",
      "vendorJapanese": "Extract data by connecting the <b>Output</b> to different attribute types:<br>• text → <i>string</i><br>• color (VTT) → <i>color</i><br>• position/line (VTT) → <i>position</i><br>• align (VTT) → <i>text alignment</i><br>• subtitle index → <i>integer</i>",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "将<b>输出</b>连接到不同类型的属性以提取数据：<br>• 文本 → <i>字符串</i><br>• 颜色（VTT）→ <i>颜色</i><br>• 位置/行（VTT）→ <i>位置</i><br>• 对齐（VTT）→ <i>文本对齐方式</i><br>• 字幕索引 → <i>整数</i>"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "將<b>輸出</b>連接到不同類型的屬性以擷取資料：<br>• 文字 → <i>字串</i><br>• 色彩（VTT）→ <i>色彩</i><br>• 位置/行（VTT）→ <i>位置</i><br>• 對齊（VTT）→ <i>文字對齊方式</i><br>• 字幕索引 → <i>整數</i>"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "<b>出力</b>をさまざまな型の属性に接続してデータを抽出します：<br>• テキスト → <i>文字列</i><br>• カラー（VTT）→ <i>カラー</i><br>• 位置/行（VTT）→ <i>位置</i><br>• 揃え（VTT）→ <i>テキストの配置</i><br>• 字幕のインデックス → <i>整数</i>"
        }
      }
    },
    {
      "catalogId": "Definitions/Translation/nodeStrings",
      "fieldPath": [
        "attributes",
        "timeOffset",
        "name"
      ],
      "source": "Time Offset",
      "notes": [
        "As in \"Time Offset\" — a shift applied to subtitle timing, measured in seconds."
      ],
      "owner": "subtitle",
      "key": "nodeAttr:subtitle.timeOffset",
      "vendorJapanese": "Time Offset",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "时间偏移"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "時間偏移"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "タイムオフセット"
        }
      }
    },
    {
      "catalogId": "Definitions/Translation/nodeStrings",
      "fieldPath": [
        "info",
        "tooltip"
      ],
      "source": "Extract data from a .vtt or .srt file to create closed captions synced to a Composition's time.",
      "notes": [
        "\"SRT\" and \"VTT\" are subtitle file format abbreviations (SubRip and WebVTT) that name the file types this node reads. \"Closed Captions\" is interchangable with \"Subtitles\""
      ],
      "owner": "subtitle",
      "key": "nodeInfo:subtitle",
      "vendorJapanese": "Extract data from a .vtt or .srt file to create closed captions synced to a Composition's time.",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "从 .vtt 或 .srt 文件中提取数据，创建与合成时间同步的字幕。"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "從 .vtt 或 .srt 檔案擷取資料，建立與合成時間同步的字幕。"
        },
        "ja_JP": {
          "decision": "translate",
          "text": ".vtt または .srt ファイルからデータを抽出し、コンポジションの時間に同期する字幕を作成します。"
        }
      }
    },
    {
      "catalogId": "Definitions/Translation/nodeStrings",
      "fieldPath": [
        "info",
        "name"
      ],
      "source": "Subtitle",
      "notes": [
        "\"Subtitle\" here means a text overlay containing translated dialogue or narration."
      ],
      "owner": "subtitle",
      "key": "nodeName:subtitle",
      "vendorJapanese": "Subtitle",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "字幕"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "字幕"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "字幕"
        }
      }
    },
    {
      "catalogId": "Learn/Guides/Translation/strings",
      "fieldPath": [
        "onboarding.firstLaunch.step0.title"
      ],
      "source": "Let’s look around",
      "notes": [
        "An invitation to explore the app together, at the start of a guided introduction."
      ],
      "key": "onboarding.firstLaunch.step0.title",
      "vendorJapanese": "Let’s look around",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "一起熟悉一下界面"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "一起熟悉一下介面"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "画面を見てみましょう"
        }
      }
    },
    {
      "catalogId": "Learn/Guides/Translation/strings",
      "fieldPath": [
        "onboarding.question.answer.newToAnimation.subtitle"
      ],
      "source": "This is my first animation tool.",
      "notes": [
        "Said by the person answering, in the first person. \"Tool\" means a piece of software."
      ],
      "key": "onboarding.question.answer.newToAnimation.subtitle",
      "vendorJapanese": "This is my first animation tool.",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "这是我第一次使用动画工具。"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "這是我第一次使用動畫工具。"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "アニメーションツールを使うのは初めてです。"
        }
      }
    },
    {
      "catalogId": "Learn/Guides/Translation/strings",
      "fieldPath": [
        "onboarding.question.answer.newToAnimation.title"
      ],
      "source": "New to animation",
      "notes": [
        "An answer meaning the person has never made animations before."
      ],
      "key": "onboarding.question.answer.newToAnimation.title",
      "vendorJapanese": "New to animation",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "刚接触动画"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "剛接觸動畫"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "アニメーションは初めて"
        }
      }
    },
    {
      "catalogId": "Learn/Guides/Translation/strings",
      "fieldPath": [
        "onboarding.question.answer.proMotionTools.subtitle"
      ],
      "source": "Adobe® After Effects® or similar.",
      "notes": [
        "Adobe® After Effects® is the registered name of a software product made by Adobe. \"Similar\" means other software like it."
      ],
      "key": "onboarding.question.answer.proMotionTools.subtitle",
      "vendorJapanese": "Adobe® After Effects® or similar.",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "Adobe® After Effects® 等。"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "Adobe® After Effects® 等。"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "Adobe® After Effects® など。"
        }
      }
    },
    {
      "catalogId": "Learn/Guides/Translation/strings",
      "fieldPath": [
        "onboarding.question.answer.proMotionTools.title"
      ],
      "source": "Pro motion tools",
      "notes": [
        "An answer meaning the person has used professional software for motion graphics, which is animated graphic design. \"Pro\" is short for professional."
      ],
      "key": "onboarding.question.answer.proMotionTools.title",
      "vendorJapanese": "Pro motion tools",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "用过专业动效工具"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "用過專業動態設計工具"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "プロ向けのモーショングラフィックスツールを使用"
        }
      }
    },
    {
      "catalogId": "Learn/Guides/Translation/strings",
      "fieldPath": [
        "onboarding.question.answer.simpleTools.subtitle"
      ],
      "source": "Canva, Keynote®, Figma® or similar.",
      "notes": [
        "Canva, Keynote® and Figma® are names of software products; Keynote® and Figma® are registered names. \"Similar\" means other software like them."
      ],
      "key": "onboarding.question.answer.simpleTools.subtitle",
      "vendorJapanese": "Canva, Keynote®, Figma® or similar.",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "Canva、Keynote®、Figma® 等。"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "Canva、Keynote®、Figma® 等。"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "Canva、Keynote®、Figma® など。"
        }
      }
    },
    {
      "catalogId": "Learn/Guides/Translation/strings",
      "fieldPath": [
        "onboarding.question.answer.simpleTools.title"
      ],
      "source": "Simple tools",
      "notes": [
        "An answer meaning the person has used easy, general-purpose design or presentation software. \"Tools\" means pieces of software."
      ],
      "key": "onboarding.question.answer.simpleTools.title",
      "vendorJapanese": "Simple tools",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "用过简单的工具"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "用過簡易工具"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "手軽なツールを使用"
        }
      }
    },
    {
      "catalogId": "Learn/Guides/Translation/strings",
      "fieldPath": [
        "onboarding.question.answer.usedCavalryBefore.subtitle"
      ],
      "source": "Returning or reinstalling.",
      "notes": [
        "Describes the person answering: they are coming back to the app after using it before, or installing it again."
      ],
      "key": "onboarding.question.answer.usedCavalryBefore.subtitle",
      "vendorJapanese": "Returning or reinstalling.",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "我回来继续使用，或刚刚重新安装。"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "我回來繼續使用，或剛重新安裝。"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "利用を再開したか、再インストールしました。"
        }
      }
    },
    {
      "catalogId": "Learn/Guides/Translation/strings",
      "fieldPath": [
        "onboarding.question.answer.usedCavalryBefore.title"
      ],
      "source": "I’ve used Cavalry before",
      "notes": [
        "Said by the person answering, in the first person. Cavalry is the name of the app."
      ],
      "key": "onboarding.question.answer.usedCavalryBefore.title",
      "vendorJapanese": "I’ve used Cavalry before",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "我用过 Cavalry"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "我用過 Cavalry"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "Cavalry を使ったことがある"
        }
      }
    },
    {
      "catalogId": "Learn/Guides/Translation/strings",
      "fieldPath": [
        "onboarding.question.button.getStarted"
      ],
      "source": "Get started",
      "notes": [
        "A button label. \"Get started\" means begin."
      ],
      "key": "onboarding.question.button.getStarted",
      "vendorJapanese": "Get started",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "开始"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "開始"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "始める"
        }
      }
    },
    {
      "catalogId": "Learn/Guides/Translation/strings",
      "fieldPath": [
        "onboarding.question.label"
      ],
      "source": "Welcome to Cavalry",
      "notes": [
        "Cavalry is the name of the app. A greeting to someone opening the app for the first time."
      ],
      "key": "onboarding.question.label",
      "vendorJapanese": "Welcome to Cavalry",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "欢迎使用 Cavalry"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "歡迎使用 Cavalry"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "Cavalry へようこそ"
        }
      }
    },
    {
      "catalogId": "Learn/Guides/Translation/strings",
      "fieldPath": [
        "onboarding.question.reason"
      ],
      "source": "Your answer helps us improve this tour.",
      "notes": [
        "\"Tour\" means a short guided introduction that shows a new user around the app, one panel at a time."
      ],
      "key": "onboarding.question.reason",
      "vendorJapanese": "Your answer helps us improve this tour.",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "你的回答能帮助我们改进新手引导。"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "你的回答能協助我們改善新手導覽。"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "回答はこのツアーの改善に役立てられます。"
        }
      }
    },
    {
      "catalogId": "Learn/Guides/Translation/strings",
      "fieldPath": [
        "onboarding.question.title"
      ],
      "source": "How familiar are you with animation tools?",
      "notes": [
        "A question asking how much experience the person has with software for making animations."
      ],
      "key": "onboarding.question.title",
      "vendorJapanese": "How familiar are you with animation tools?",
      "translations": {
        "zh-Hans": {
          "decision": "translate",
          "text": "你对动画工具有多熟悉？"
        },
        "zh-Hant": {
          "decision": "translate",
          "text": "你對動畫工具有多熟悉？"
        },
        "ja_JP": {
          "decision": "translate",
          "text": "アニメーションツールの使用経験を教えてください。"
        }
      }
    }
  ],
  "removedEntries": [
    {
      "key": "attrInfo:subtitleExtractor.timeOffset",
      "source": "Offset subtitle timings by a number of seconds.",
      "notes": [
        "\"Offset\" here is used as a verb meaning to shift the subtitle timings forward or backward by a number of seconds."
      ]
    },
    {
      "key": "nodeAttr:subtitleExtractor.asset",
      "source": "Subtitle File",
      "notes": [
        "As in \"Subtitle File\" — the imported file containing subtitle text and timing."
      ]
    },
    {
      "key": "nodeAttr:subtitleExtractor.out",
      "source": "Output",
      "notes": [
        "As in \"Output\" — the connection point where this node passes its extracted value to other attributes."
      ]
    },
    {
      "key": "nodeAttr:subtitleExtractor.subtitleCount",
      "source": "Subtitle Count",
      "notes": [
        "As in \"Subtitle Count\" — the total number of subtitle entries detected in the loaded file."
      ]
    },
    {
      "key": "nodeAttr:subtitleExtractor.subtitleHelp",
      "source": "Connect the <b>Output</b> to different attribute types to extract different data:<br><b>String</b> — subtitle text<br><b>Colour</b> — text colour (VTT)<br><b>Position</b> — pixel coordinates (VTT)<br><b>Alignment</b> — text alignment (VTT)<br><b>Integer</b> — subtitle index",
      "notes": [
        "\"Output\" here is the connection point through which the extracted subtitle data is passed to other attribute types."
      ]
    },
    {
      "key": "nodeAttr:subtitleExtractor.timeOffset",
      "source": "Time Offset",
      "notes": [
        "As in \"Time Offset\" — a shift applied to subtitle timing, measured in seconds."
      ]
    },
    {
      "key": "nodeInfo:subtitleExtractor",
      "source": "Extract subtitle data from an SRT or VTT file based on the current composition time.",
      "notes": [
        "\"SRT\" and \"VTT\" are subtitle file format abbreviations (SubRip and WebVTT) that name the file types this node reads."
      ]
    },
    {
      "key": "nodeName:subtitleExtractor",
      "source": "Subtitle Extractor",
      "notes": [
        "\"Extractor\" here means a tool that pulls/reads data out of a file."
      ]
    }
  ]
};
