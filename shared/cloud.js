'use strict';

/* ==================== Plug-in Cloud Adapter (No-Op Stub — Part 2/7 of #13) ====================
 * Pure-static, removable cloud sync contract shared by crazy-elevator/ and crazy-elevator-movers/.
 * - Single-Player mode (?mode=single or default): never loads Firebase SDK, zero network calls.
 * - Cloud mode (?mode=online): wired in PR 3/7 (Google Sign-In) & PR 4/7 (Firestore sync).
 */
(function initCloudSyncStub(global){
  function readRequestedMode(){
    try{
      const params = new URLSearchParams(global.location ? global.location.search : '');
      const m = (params.get('mode') || '').toLowerCase();
      return m === 'online' ? 'online' : 'single';
    }catch(_){
      return 'single';
    }
  }

  let activeGameId = null;
  let activeSaveKey = null;
  let activeMode = readRequestedMode();

  const CloudSync = {
    /** Initialize adapter for a game ('flyers' | 'movers'). Non-blocking no-op in PR 2. */
    init(opts){
      if(opts && opts.gameId) activeGameId = String(opts.gameId);
      if(opts && opts.saveKey) activeSaveKey = String(opts.saveKey);
      activeMode = readRequestedMode();
      return { gameId: activeGameId, saveKey: activeSaveKey, mode: activeMode, enabled: false };
    },

    /** Returns 'single' or 'online'. */
    getMode(){
      return activeMode;
    },

    /** True only when Cloud Mode is active and signed in (always false in stub / Single-Player). */
    isOnline(){
      return false;
    },

    /** Coarse checkpoint hook ('room_clear' | 'floor_clear' | 'drill_complete' | 'mock_complete'). */
    onCheckpoint(/* reason, stateSnapshot, meta */){
      // No-op in Single-Player and PR 2 stub; never blocks gameplay or throws.
    },

    /** Optional hook invoked after localStorage save() completes. */
    onSave(/* stateSnapshot */){
      // No-op in Single-Player and PR 2 stub.
    }
  };

  global.CloudSync = CloudSync;
})(typeof window !== 'undefined' ? window : globalThis);
