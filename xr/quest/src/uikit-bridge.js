// xr/web/js/ui-vr.js는 웹에서 vendor/uikit.js 묶음을 쓴다. Quest 앱에서는 같은 이름을 IWSDK에 들어 있는
// 같은 라이브러리(@pmndrs/uikit, Meta Horizon 디자인 시스템 uikit-horizon, lucide 아이콘, pointer-events)로 잇는다.
import { Vector3 } from 'three';
import * as L from './lucide-used.js';   // 쓰는 아이콘만 (전부 묶으면 수 MB)
export * as UI from '@pmndrs/uikit';
export * as H from '@pmndrs/uikit-horizon';
export { createRayPointer } from '@pmndrs/pointer-events';

// lucide 아이콘의 경계 상자를 그림 크기(예: 꺾쇠 14×8)가 아니라 아이콘 판(viewBox 24×24)으로 고정한다.
// 그대로 두면 아이콘마다 가로세로 비율이 달라 Horizon 버튼의 정사각형 아이콘 칸(24, 작은 버튼 16)을 벗어나 늘어난다.
const VB = { center: new Vector3(12, -12, 0), size: new Vector3(24, 24, 0.00001) };
const fixed = C => class extends C {
  constructor(...a) {
    super(...a);
    this.boundingBox.subscribe(v => { if (v && v !== VB) this.boundingBox.value = VB; });
  }
};
export const { Mic, Square, Send, Volume2, VolumeX, RotateCcw, Glasses, Upload, Box, Atom, Layers, Grid3x3, Link, Rotate3d, Axis3d, FlipHorizontal2, GraduationCap, FlaskConical, Sparkles, ChartColumn, Info, List, ChevronUp, ChevronDown, ChevronRight, ChevronLeft, X, Plus, Minus, CircleDashed, Layers2, WandSparkles, BookOpen, RefreshCw, Play, Pause, MessageSquare, TriangleAlert, Check, Orbit, Hexagon, Diamond, LoaderCircle, Blend, Move3d, Waves, ArrowLeftRight, Ellipsis, Trash2, Hand, Gamepad2, Eye } = Object.fromEntries(Object.entries(L).map(([n, C]) => [n, fixed(C)]));
