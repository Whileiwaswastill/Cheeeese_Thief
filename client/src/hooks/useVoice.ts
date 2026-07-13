import { useEffect, useRef, useCallback } from 'react';
import Peer, { MediaConnection } from 'peerjs';
import { useGameStore } from '../store/gameStore';
import { useVoiceStore } from '../store/voiceStore';
import { getServerUrl } from '../services/socket';
import { parsePeerConfig } from '../services/serverUrl';

export function useVoice() {
  const peerRef = useRef<Peer | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const connectionsRef = useRef<Map<string, MediaConnection>>(new Map());
  const { playerId, roomCode, players } = useGameStore();
  const { voiceEnabled, localMuted, setMicPermission, setPeerState, removePeer, clearPeers } =
    useVoiceStore();

  // 初始化 PeerJS
  const initPeer = useCallback(async () => {
    if (!playerId || !roomCode) return;

    // 获取麦克风权限
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      localStreamRef.current = stream;
      setMicPermission('granted');

      // 初始静音（等待语音开启）
      stream.getAudioTracks().forEach((track) => {
        track.enabled = false;
      });
    } catch (err) {
      console.warn('[语音] 麦克风权限被拒绝:', err);
      setMicPermission('denied');
      return; // 无麦克风也能玩（文字聊天）
    }

    // 创建 Peer（根据当前服务器地址动态配置）
    const peerConfig = parsePeerConfig(getServerUrl());
    const peer = new Peer(playerId, {
      ...peerConfig,
      debug: 0,
    });

    peerRef.current = peer;

    peer.on('open', (id) => {
      console.log('[语音] Peer 已就绪:', id);
    });

    // 接听来电
    peer.on('call', (call) => {
      const stream = localStreamRef.current;
      if (!stream) return;

      call.answer(stream);

      call.on('stream', (remoteStream) => {
        const remotePlayerId = call.peer;
        console.log('[语音] 收到远端音频流:', remotePlayerId);
        setupRemoteAudio(remotePlayerId, remoteStream);
        setPeerState(remotePlayerId, { connected: true });
      });

      call.on('close', () => {
        const remotePlayerId = call.peer;
        setPeerState(remotePlayerId, { connected: false });
      });

      call.on('error', (err) => {
        console.warn('[语音] 连接错误:', call.peer, err);
        setPeerState(call.peer, { connected: false });
      });

      connectionsRef.current.set(call.peer, call);
    });

    peer.on('error', (err) => {
      console.error('[语音] Peer 错误:', err);
    });

    peer.on('disconnected', () => {
      console.log('[语音] Peer 断开，尝试重连...');
      peer.reconnect();
    });
  }, [playerId, roomCode]);

  // 连接到其他玩家
  const connectToPlayers = useCallback(() => {
    const peer = peerRef.current;
    const localStream = localStreamRef.current;
    if (!peer || !localStream || !playerId) return;

    const otherPlayers = players.filter(
      (p) => p.id !== playerId && p.isConnected
    );

    for (const player of otherPlayers) {
      // 避免重复连接
      if (connectionsRef.current.has(player.id)) continue;

      console.log('[语音] 呼叫:', player.nickname, player.id);
      const call = peer.call(player.id, localStream);

      call.on('stream', (remoteStream) => {
        setupRemoteAudio(player.id, remoteStream);
        setPeerState(player.id, { connected: true });
      });

      call.on('close', () => {
        setPeerState(player.id, { connected: false });
      });

      call.on('error', (err) => {
        console.warn('[语音] 呼叫失败:', player.nickname, err);
        setPeerState(player.id, { connected: false });
      });

      connectionsRef.current.set(player.id, call);
    }
  }, [playerId, players]);

  // 设置远端音频
  const setupRemoteAudio = (remotePlayerId: string, stream: MediaStream) => {
    // 移除旧的 audio 元素
    const existingAudio = document.getElementById(`audio-${remotePlayerId}`);
    if (existingAudio) {
      existingAudio.remove();
    }

    const audio = new Audio();
    audio.id = `audio-${remotePlayerId}`;
    audio.srcObject = stream;
    audio.autoplay = true;

    // 检测说话状态
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const source = audioContext.createMediaStreamSource(stream);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    let speakingCheckInterval: ReturnType<typeof setInterval>;

    const checkSpeaking = () => {
      analyser.getByteFrequencyData(dataArray);
      const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
      const isSpeaking = average > 30;
      setPeerState(remotePlayerId, { speaking: isSpeaking });
    };

    audio.addEventListener('play', () => {
      speakingCheckInterval = setInterval(checkSpeaking, 200);
    });

    audio.addEventListener('pause', () => {
      clearInterval(speakingCheckInterval);
      setPeerState(remotePlayerId, { speaking: false });
    });

    audio.addEventListener('ended', () => {
      clearInterval(speakingCheckInterval);
    });

    document.body.appendChild(audio);
  };

  // 静音/取消静音本地
  const toggleMute = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;

    const newMuted = !useVoiceStore.getState().localMuted;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !newMuted;
    });
    useVoiceStore.getState().setLocalMuted(newMuted);
  }, []);

  // 清理
  const cleanup = useCallback(() => {
    // 关闭所有连接
    connectionsRef.current.forEach((conn) => conn.close());
    connectionsRef.current.clear();

    // 关闭 Peer
    if (peerRef.current) {
      peerRef.current.destroy();
      peerRef.current = null;
    }

    // 停止本地流
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    // 移除所有 audio 元素
    players.forEach((p) => {
      const audio = document.getElementById(`audio-${p.id}`);
      if (audio) audio.remove();
    });

    clearPeers();
  }, []);

  // 初始化
  useEffect(() => {
    if (playerId && roomCode) {
      initPeer();
    }

    return () => {
      cleanup();
    };
  }, [playerId, roomCode]);

  // 当玩家列表变化时重连
  useEffect(() => {
    if (peerRef.current && localStreamRef.current && voiceEnabled) {
      connectToPlayers();
    }
  }, [players, voiceEnabled]);

  // 监听语音开关事件（从 Socket）
  useEffect(() => {
    const handleVoiceEnable = () => {
      useVoiceStore.getState().setVoiceEnabled(true);
      // 开启本地音频轨道
      if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach((track) => {
          track.enabled = !useVoiceStore.getState().localMuted;
        });
      }
      // 连接玩家
      setTimeout(() => connectToPlayers(), 500);
    };

    const handleVoiceDisable = () => {
      useVoiceStore.getState().setVoiceEnabled(false);
      // 关闭本地音频轨道
      if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach((track) => {
          track.enabled = false;
        });
      }
    };

    window.addEventListener('voice-enable', handleVoiceEnable);
    window.addEventListener('voice-disable', handleVoiceDisable);

    return () => {
      window.removeEventListener('voice-enable', handleVoiceEnable);
      window.removeEventListener('voice-disable', handleVoiceDisable);
    };
  }, [connectToPlayers]);

  // 监听 WebRTC 信令（通过 Socket.io 中继）
  useEffect(() => {
    const handleSignal = (event: Event) => {
      const { from, signal } = (event as CustomEvent).detail;
      // PeerJS 会自动处理 call/answer，这里主要做日志和手动信令场景
      console.log('[语音] 收到信令:', from);
    };

    window.addEventListener('voice-signal', handleSignal);
    return () => window.removeEventListener('voice-signal', handleSignal);
  }, []);

  return {
    toggleMute,
    isReady: peerRef.current !== null && localStreamRef.current !== null,
  };
}
