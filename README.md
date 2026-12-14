# SRT Sidecheck

Catch missing translations and timing errors before publishing a video.
This offline Node.js CLI checks one UTF-8 SRT file per requested language.
It only reads subtitles. The video path supplies the filename stem, so you can run checks before rendering.

[Open the subtitle checker · 자막 검사 시작](https://hanabcde2.github.io/srt-sidecheck/) · [Offline downloads](https://github.com/hanabcde2/srt-sidecheck/releases/latest) · [Share feedback](https://github.com/hanabcde2/srt-sidecheck/issues/new?template=feedback.md) · [Contribute](CONTRIBUTING.md)

Try the built-in example. Cue 2 starts at 1.8 seconds while cue 1 ends at 2 seconds. Then drop one or more SRT files to check your own export. Files are processed in your browser. To check for missing languages, use the command line below.

설치 없이 위 링크에서 시간 겹침 예제를 눌러 보세요. 자막 파일을 끌어 놓으면 브라우저에서 바로 검사합니다. 인터넷 없이 쓰려면 배포본에서 HTML 파일을 내려받아 열면 됩니다.

## Command line

Use Node.js 22 or later. No npm install is needed.

```sh
git clone https://github.com/hanabcde2/srt-sidecheck.git
cd srt-sidecheck
node sidecheck.mjs example/demo.mp4 ko,en --duration 3
```

```text
OK example/demo.ko.srt (2 cues)
OK example/demo.en.srt (2 cues)
```

Add a missing language to see a failure. The second command prints a machine-readable report.

```sh
node sidecheck.mjs example/demo.mp4 ko,en,fr
node sidecheck.mjs example/demo.mp4 ko,en --duration 2.5 --json
```

## Check your files

For `lesson.v2.mp4` and `en,pt-BR`, place `lesson.v2.en.srt` and `lesson.v2.pt-BR.srt` alongside the video. Match the filename case. Quote paths with spaces.

- Use numeric cue IDs, comma timestamps like `00:01:02,500`, and a blank line between cues. Multiline text, UTF-8 BOM and CRLF are supported.
- The checker flags empty files, malformed ranges, nonpositive durations, and missing text. Overlaps report their duration in milliseconds; out-of-order starts keep a separate message. Adjacent cues can share an endpoint.
- Supply `--duration` in seconds to check the end boundary. Without it, no video length check runs.
- Exit status is 0 for success, 1 for subtitle issues and 2 for invalid arguments.
- This strict format excludes positioning metadata and intentional overlaps. It does not compare translations or verify audio synchronization.

Run tests with `node --test sidecheck.test.mjs`. For bug reports, include the Node version, command and a small invented subtitle sample. Please omit private footage and transcripts.

## 한국어 사용법

Node.js 22 이상에서 별도 패키지 설치 없이 실행합니다. 영상 이름이 `여행.mp4`라면 같은 폴더에 `여행.ko.srt`와 `여행.en.srt`를 두세요.

```sh
node sidecheck.mjs "여행.mp4" ko,en --duration 90.5
```

자막 누락, 빈 문구, 잘못된 시간 형식, 시간 겹침을 검사합니다. 영상 길이를 초 단위로 입력하면 마지막 시간을 넘긴 자막도 찾습니다. 실제 영상은 열지 않으며 파일을 외부로 전송하지 않습니다. 오류가 표시되면 해당 언어 파일에서 표시된 순서의 자막 블록을 확인하세요.

## License

MIT
