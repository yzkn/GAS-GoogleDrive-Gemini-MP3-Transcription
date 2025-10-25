// Copyright (c) 2025 YA-androidapp(https://github.com/yzkn) All rights reserved.

// const
const ENTRY_TYPE = {
    BOTH: "both",
    FOLDER: "folder",
    FILE: "file"
};


// ----------


function listFilesRecursively(rootFolderClass, type, func) {
    const files = rootFolderClass.getFiles()
    const folders = rootFolderClass.getFolders()

    if (type == ENTRY_TYPE.BOTH || type == ENTRY_TYPE.FILE) {
        while (files.hasNext()) {
            func(files.next(), ENTRY_TYPE.FILE)
        }
    }

    while (folders.hasNext()) {
        const folder = folders.next()
        if (type == ENTRY_TYPE.BOTH || type == ENTRY_TYPE.FOLDER) { func(folder, ENTRY_TYPE.FOLDER) }
        listFilesRecursively(folder, type, func)
    }
}

function listFiles(folder, type) {
    let fileList = [];

    listFilesRecursively(folder, type, function (entry, type) {
        const obj = {};
        obj['id'] = entry.getId();
        obj['date'] = Utilities.formatDate(entry.getLastUpdated(), 'JST', 'yyyyMMdd HHmmss');
        obj['name'] = entry.getName();
        obj['url'] = entry.getUrl();
        obj['type'] = type;
        fileList.push(obj);
    });

    // nameの降順でソート
    fileList.sort(function (a, b) {
        if (a.name > b.name) {
            return -1;
        } else {
            return 1;
        }
    })

    return fileList;
}

function callGemini(fileItem) {
    const file = DriveApp.getFileById(fileItem['id']);
    const blob = file.getBlob();
    const base64Audio = Utilities.base64Encode(blob.getBytes());



    const GEMINI_API_KEY = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
    console.log(GEMINI_API_KEY);

    const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent';

    //プロンプトを記述する
    let prompt = `あなたは、音源から文字起こしをするプロフェッショナルです。
                  アップロードされた音声ファイルを文字起こしし、配列形式で返してください。制約事項を守り、開始時間と表示時間のフォーマット、
                  配列の各列の値の仕様に従って出力する配列形式の通りのデータを返してください。

                  #音声ファイルの仕様

                  - 音声ファイルの言語: 日本語
                  - 音声ファイルの形式: mp3

                  #制約事項

                  - 出力する配列形式に従ったデータだけを返してください。余計な解説や説明は一切不要です。
                  - 表示時間は終了時間ではなく、終了時間から開始時間を差し引いた時間差であり、終了時間ではありません。
                  - 1つの発言内容の文字数は30文字以内にしてください。また発言内容の中身は改行しないでください。

                  #タイムスタンプの厳格なフォーマット

                  - 全てのタイムスタンプ（開始時間、表示時間）は、必ず hh:mm:ss,ms という形式に従ってください。
                  - hh (時)、mm (分)、ss (秒) は、常に2桁の数字でなければなりません。値が10未満の場合は、必ず先頭を0で埋めてください（ゼロパディング）。
                  - ms (ミリ秒) は、常に3桁の数字でなければなりません。値が100未満の場合は、先頭を0で埋めてください。
                  - このルールは絶対であり、いかなる場合も省略は許可されません。

                  #厳格なフォーマットの具体例

                  - 良い例: 00:00:05,500
                  - 良い例: 00:01:32,080
                  - 良い例: 01:15:45,123
                  - 悪い例: 1:32,080 （hhの省略とmmのゼロパディング不足）
                  - 悪い例: 00:01:32,80 （msの桁数不足）

                  #配列の各列の値

                  - 開始時間: 発言の開始時刻。上記の厳格なフォーマットに従ってください。（例: 00:01:34,689）
                  - 表示時間: 発言の継続時間（終了時間 - 開始時間）。上記の厳格なフォーマットに従ってください。（例: 00:00:04,400）
                  - 字幕: 発言内容のテキスト。

                  #出力する配列形式

                  [
                    ["00:00:02,300","00:00:04,000", "北海道は素晴らしい場所です​"],
                    ["00:01:06,300","00:00:06,500", "厚岸駅で売ってる牡蠣飯弁当は最高の一品"],
                  ]

                  #最終指示

                  以上の全てのルール、特に「タイムスタンプの厳格なフォーマット」を完璧に守り、JSON配列のデータのみを出力してください。他のテキストは一切不要です。
                  `


    //リクエストのpayloadを構築
    const payload = {
      contents: [{
        role: "user",
        parts: [
          // 指示プロンプト
          {
            "text": prompt
          },
          // 音声データ
          {
            inlineData: {
              mimeType: "audio/mp3",
              data: audioBase64
            }
          }
        ]
      }]
    };

    //リクエストオプションを指定
    const options = {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(payload)
    };

    const response = UrlFetchApp.fetch(url, options);
    const data = JSON.parse(response);
    const content = data['candidates'][0]['content']['parts'][0]['text'];
    console.log(content);
}


// ----------


function myFunction() {
    console.log("Hello, world!!");

    const ROOT_FOLDER_ID = PropertiesService.getScriptProperties().getProperty("ROOT_FOLDER_ID");
    console.log(ROOT_FOLDER_ID)
    const folder = DriveApp.getFolderById(ROOT_FOLDER_ID);
    console.log(folder.getName());

    const result = listFiles(folder, ENTRY_TYPE.FILE);
    console.log(result.length);
    // console.log(result);

    const firstItem = result[0];
    callGemini(firstItem);

    console.log("Done!!");
}

// Webアプリとして実行
function doGet() {
    myFunction();
}
