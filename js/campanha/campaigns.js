import { initImpostor, syncImpostor, stopImpostor, impostorTab, impostorPane, bindImpostor, omensHtml } from "../percy/impostor.js";
import { initBonds, bondsHtml, waitHtml } from "../percy/bonds.js";
import { showAlert, showConfirm } from "../base/dialogs.js";
import { applyAura } from "../ui/fx-aura.js";
import { isConfigured, getDb, getFirestoreFns } from "../base/firebase-core.js";
import { getCurrentHandle, getCurrentUid, ensureHandle } from "../base/identity.js";
import {
  ATTRS, ATTR_POINTS_TOTAL, ATTR_MAX, attrValue, validateAttrs, maxDamageOf, bodyState,
  bleedProgress, computeBleedTicks, BLEED_TICKS, D20_TESTS, rollD20, fxRollFlag, d20Message,
  HERBS, HERB_MIX_BONUS, HERB_SANITY_RESTORE, herbEffect, herbEffectText, INSANE_DESC, carryCapacity, itemsCarried
} from "../base/rules.js";
import { DICE_TABLES, DEFAULT_MODE } from "../ui/dice-data.js";
import { playDeathAlert } from "../base/sound.js";
import { rollOverlay } from "../ui/dice3d.js";
import { icon, stateIcon } from "../ui/icons.js";
import { initBestiary, renderBestiary } from "./bestiary.js";
import { setPassivesActive, maxExtra } from "../base/rules.js";
import { initEmojiIcons, iconDataUri } from "../ui/emoji-icons.js";
import { hungerSeal, hungerBanner, hungerQuickRow, hungerStatusPanel, initHunger, hungerSections, hungerItemMeta, hungerItemActions, hungerControls, hungerCraftActions, bindHungerCard, mountDistrictBlock, districtHeaderHtml, attrPassiveBadge, catalogPresets } from "../hunger/hunger.js";
import { initArena, setArenaData, resetArenaData, renderArena, refreshMap } from "../hunger/hunger-arena.js";
import { renderCounter, fallenTributeFx, popDamages } from "../hunger/hunger-fx.js";
import * as HE from "../hunger/hunger-engine.js";
import { DISTRICT_BY_N } from "../hunger/hunger-data.js";
import { specialIcon, lookOf, upgradeText } from "../percy/upgrades.js";
import { sellValue, itemEffects, percyPresetOptions, percyItemInfo, buildPercyItem, addPercyItem, PERCY_BY_KEY, PERCY_CATALOG, TIER_LABEL } from "../percy/percy-items.js";
import { DIVINE_MISSIONS, MISSION_TIERS } from "../percy/divine-missions.js";
import { JOINT_MISSIONS } from "../percy/joint-missions.js";
import { jointCardHtml, openJointPart, planJointPart, jointEvents } from "../percy/joint-board.js";
import { deathScreen } from "../percy/percy-screens.js";
import { GODS } from "../percy/olympus-data.js";
import { initScene, renderScene, sceneVisual, sceneFilterMatches, sceneBadge, openSceneMenu } from "./scene.js";
import { healCardHtml, showResultOverlay } from "../ui/result-card.js";
import { initCombat, renderCombat, decorateCombat, resetCombatTab, useSlot } from "./combat.js";
import { initPercy, isPercy, isHunger, combatOn, percySections, percyPersonality, percyDrachmas, percyPurseBadge, percyPurse, percyEffects, percyFxSummary, spendActionFx, checkActionAllowed, EN, itemMeta, itemActions, attrBadge, attrBonusOf, narratorControls as percyControls, bindCard as bindPercyCard, onHits as percyOnHits, drainSig as percyDrainSig, percyDecoys, percyGhosts, mountCharBlock, mountItemFields, takenGifts as percyTakenGifts, godOf } from "../percy/percy.js";
import { filterAndSort, sortDistrictGroups } from "./char-filters.js";

// ------------------------------------------------------------
// categorias de item de inventário
// ------------------------------------------------------------
const ITEM_CATEGORIES = {
  alimento: { label: "Alimento", icon: "🍗" },
  bebida: { label: "Bebida", icon: "🥤" },
  arma: { label: "Arma", icon: "🗡️" },
  equipamento: { label: "Equipamento", icon: "🎒" },
  cura: { label: "Cura", icon: "💉" },
  erva_verde: { label: "Erva Verde", icon: "🌿" },
  erva_vermelha: { label: "Erva Vermelha", icon: "🌺" },
  erva_azul: { label: "Erva Azul", icon: "🫐" },
  erva_preta: { label: "Erva Preta", icon: "🖤" },
  armadura: { label: "Armadura", icon: "🛡️" },
  escudo: { label: "Escudo", icon: "🔰" },
  magico: { label: "Objeto mágico", icon: "✨" }
};

function categoryIcon(category){
  return (ITEM_CATEGORIES[category] && ITEM_CATEGORIES[category].icon) || "📦";
}

// ------------------------------------------------------------
// elementos
// ------------------------------------------------------------
const campaignListView = document.getElementById("campaignListView");
const campaignDetailView = document.getElementById("campaignDetailView");
const campaignGrid = document.getElementById("campaignGrid");
const campaignEmpty = document.getElementById("campaignEmpty");
const campaignsModeEl = document.getElementById("campaignsMode");
const backToCampaignsBtn = document.getElementById("backToCampaigns");
const campaignHeaderEl = document.getElementById("campaignHeader");
const rulesPanelEl = document.getElementById("rulesPanel");
const charAttrBlock = document.getElementById("charAttrBlock");
const mixModal = document.getElementById("mixModal");
const mixModalClose = document.getElementById("mixModalClose");
const mixHerbA = document.getElementById("mixHerbA");
const mixHerbB = document.getElementById("mixHerbB");
const mixHerbC = document.getElementById("mixHerbC");
const mixEffect = document.getElementById("mixEffect");
const mixError = document.getElementById("mixError");
const mixSubmit = document.getElementById("mixSubmit");
const sanityTestBtn = document.getElementById("sanityTestBtn");
const sanityModal = document.getElementById("sanityModal");
const sanityModalClose = document.getElementById("sanityModalClose");
const sanityIntro = document.getElementById("sanityIntro");
const sanityDifficulty = document.getElementById("sanityDifficulty");
const sanityDamage = document.getElementById("sanityDamage");
const sanityList = document.getElementById("sanityList");
const sanityError = document.getElementById("sanityError");
const sanitySubmit = document.getElementById("sanitySubmit");
const sanityResults = document.getElementById("sanityResults");
const sanityPickAll = document.getElementById("sanityPickAll");
const sanityPickNone = document.getElementById("sanityPickNone");
const characterGrid = document.getElementById("characterGrid");
const characterEmpty = document.getElementById("characterEmpty");
const characterSearch = document.getElementById("characterSearch");
const charSort = document.getElementById("charSort");
const charMine = document.getElementById("charMine");
const charInjured = document.getElementById("charInjured");
const charDistrict = document.getElementById("charDistrict");
const charCount = document.getElementById("charCount");
const charClear = document.getElementById("charClear");
const eventList = document.getElementById("eventList");
const eventLogEmpty = document.getElementById("eventLogEmpty");
const eventCount = document.getElementById("eventCount");
const eventFilters = document.getElementById("eventFilters");
const eventMoreBtn = document.getElementById("eventMoreBtn");
const eventLogBody = document.getElementById("eventLogBody");
const notifyBtn = document.getElementById("notifyBtn");
const notifyTestBtn = document.getElementById("notifyTestBtn");

const createCampaignBtn = document.getElementById("createCampaignBtn");
const campaignModal = document.getElementById("campaignModal");
const campaignModalClose = document.getElementById("campaignModalClose");
const campaignName = document.getElementById("campaignName");
const campaignDesc = document.getElementById("campaignDesc");
const campaignImage = document.getElementById("campaignImage");
const campaignImagePreview = document.getElementById("campaignImagePreview");
const campaignError = document.getElementById("campaignError");
const campaignSubmit = document.getElementById("campaignSubmit");

const createCharacterBtn = document.getElementById("createCharacterBtn");
const characterModal = document.getElementById("characterModal");
const characterModalTitle = document.getElementById("characterModalTitle");
const characterModalClose = document.getElementById("characterModalClose");
const charName = document.getElementById("charName");
const charGender = document.getElementById("charGender");
const charStrength = document.getElementById("charStrength");
const charWeakness = document.getElementById("charWeakness");
const charPhoto = document.getElementById("charPhoto");
const charPhotoHint = document.getElementById("charPhotoHint");
const charPhotoPreview = document.getElementById("charPhotoPreview");
const characterError = document.getElementById("characterError");
const characterSubmit = document.getElementById("characterSubmit");
const characterSubmitText = document.getElementById("characterSubmitText");

const itemModal = document.getElementById("itemModal");
const itemModalClose = document.getElementById("itemModalClose");
const itemName = document.getElementById("itemName");
const itemDescription = document.getElementById("itemDescription");
const itemCategory = document.getElementById("itemCategory");
const itemPreset = document.getElementById("itemPreset");
const itemPresetBlock = document.getElementById("itemPresetBlock");
const itemCategoryBlock = document.getElementById("itemCategoryBlock");
const itemQuantity = document.getElementById("itemQuantity");
const itemError = document.getElementById("itemError");
const itemSubmit = document.getElementById("itemSubmit");

const transferModal = document.getElementById("transferModal");
const transferModalClose = document.getElementById("transferModalClose");
const transferItemLabel = document.getElementById("transferItemLabel");
const transferTarget = document.getElementById("transferTarget");
const transferQuantity = document.getElementById("transferQuantity");
const transferError = document.getElementById("transferError");
const transferSubmit = document.getElementById("transferSubmit");

// ------------------------------------------------------------
// helpers de imagem: redimensiona no navegador e converte para
// base64 — a imagem é salva direto no documento do Firestore,
// sem precisar do Firebase Storage (que exige plano pago).
// ------------------------------------------------------------
function compressImage(file, maxDim = 640, quality = 0.72){
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) { height = Math.round(height * maxDim / width); width = maxDim; }
          else { width = Math.round(width * maxDim / height); height = maxDim; }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(img, 0, 0, width, height);
        resolve({ dataUrl: canvas.toDataURL("image/jpeg", quality) });
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function wireImagePreview(input, previewBox){
  input.addEventListener("change", () => {
    const file = input.files && input.files[0];
    if (!file) { previewBox.hidden = true; return; }
    const reader = new FileReader();
    reader.onload = (e) => {
      previewBox.querySelector("img").src = e.target.result;
      previewBox.hidden = false;
    };
    reader.readAsDataURL(file);
  });
}
wireImagePreview(campaignImage, campaignImagePreview);
wireImagePreview(charPhoto, charPhotoPreview);

// ------------------------------------------------------------
// backend abstrato: create / listen / createCharacter /
// listenCharacters / patchCharacter — implementado por
// Firebase (initFirebaseBackend) ou localStorage (initLocalBackend)
// ------------------------------------------------------------
const campaignsAPI = {
  create: null,
  listen: null,
  createCharacter: null,
  listenCharacters: null,
  patchCharacter: null,
  updateCharacterInfo: null,
  logEvent: null,
  listenEvents: null,
  transferItem: null,
  transferDrachmas: null,
  patchCampaign: null,
  claimTick: null,
  claimAutoDrop: null,
  bulkPatchCharacters: null,
  applyBleeding: null,
  // lista viva (cartões): presença online + contagem de fichas/jogadores
  listenLive: null,
  heartbeat: null,
  syncStats: null,
  // editar / excluir
  updateCampaignInfo: null,
  deleteCampaign: null,
  deleteCharacter: null,
  ensureHermesStock: null,
  buyHermesItem: null,
  ensureDivineMission: null,
  claimDivineMission: null,
  claimJointPart: null
};

// ------------------------------------------------------------
// lógica pura de transferência de item — usada tanto pelo
// backend Firebase (dentro de uma transação) quanto pelo local
// ------------------------------------------------------------
function computeTransfer(fromItems, toItems, itemId, quantity, toCapacity = null){
  const fromList = [...fromItems];
  const idx = fromList.findIndex((it) => it.id === itemId);
  if (idx === -1) return null;

  const item = fromList[idx];
  const qty = Math.max(1, Math.min(quantity, item.quantity));
  if (item.unique && toItems.some((it) => it.key === item.key)) return { unique: true };
  if (toCapacity !== null && !item.noSlot && itemsCarried(toItems) + qty > toCapacity) return { full: true };

  if (qty >= item.quantity) {
    fromList.splice(idx, 1);
  } else {
    fromList[idx] = { ...item, quantity: item.quantity - qty };
  }

  // o item vai inteiro (arma, munição, usos, escudo...); só empilha com iguais e intactos (Jogos Vorazes)
  const moved = { ...item, quantity: qty, id: `i_${Date.now()}_${Math.random().toString(36).slice(2, 8)}` };
  let toList = [...toItems];
  const matchIdx = toList.findIndex((it) => (item.key ? HE.canStack(it, moved) : (it.name === item.name && it.category === item.category && !it.atk && !it.def)));
  if (matchIdx !== -1) {
    toList[matchIdx] = { ...toList[matchIdx], quantity: toList[matchIdx].quantity + qty };
  } else {
    toList.push(moved);
  }

  return { fromItems: fromList, toItems: toList, moved: { name: item.name, quantity: qty } };
}

async function initFirebaseBackend(){
  const db = await getDb();
  const { collection, addDoc, doc, setDoc, updateDoc, runTransaction, writeBatch, query, orderBy, limit, where, deleteDoc, onSnapshot, serverTimestamp, Timestamp, getDocs: getDocsOf } = await getFirestoreFns();

  campaignsAPI.create = async ({ name, description, imageFile }) => {
    const creator = getCurrentHandle();
    const creatorUid = getCurrentUid();
    let imageUrl = "";
    if (imageFile) {
      const { dataUrl } = await compressImage(imageFile, 640, 0.72);
      imageUrl = dataUrl;
    }
    const docRef = await addDoc(collection(db, "campaigns"), {
      name, description, creator, creatorUid, imageUrl, createdAt: serverTimestamp()
    });
    return docRef.id;
  };

  campaignsAPI.listen = (callback) => {
    const q = query(collection(db, "campaigns"), orderBy("createdAt", "desc"));
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  };

  campaignsAPI.createCharacter = async (campaignId, { fullName, gender, strength, weakness, photoFile, attrs, extra }) => {
    const creator = getCurrentHandle();
    const creatorUid = getCurrentUid();
    let photoUrl = "";
    if (photoFile) {
      const { dataUrl } = await compressImage(photoFile, 480, 0.72);
      photoUrl = dataUrl;
    }
    const charsRef = collection(db, "campaigns", campaignId, "characters");
    const docRef = await addDoc(charsRef, {
      fullName, gender, strength, weakness, photoUrl,
      creator, creatorUid, damage: 0, injuries: "", items: [], sanity: 0, bleeding: null, attrs: attrs || null, ...(extra || {}), createdAt: serverTimestamp()
    });
    return docRef.id;
  };

  campaignsAPI.listenCharacters = (campaignId, callback) => {
    const q = query(collection(db, "campaigns", campaignId, "characters"), orderBy("createdAt", "asc"));
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  };

  campaignsAPI.patchCharacter = async (campaignId, characterId, patch) => {
    await updateDoc(doc(db, "campaigns", campaignId, "characters", characterId), patch);
  };

  campaignsAPI.updateCharacterInfo = async (campaignId, characterId, { fullName, gender, strength, weakness, photoFile, extra }) => {
    const patch = { fullName, gender, strength, weakness, ...(extra || {}) };
    if (photoFile) {
      const { dataUrl } = await compressImage(photoFile, 480, 0.72);
      patch.photoUrl = dataUrl;
    }
    await updateDoc(doc(db, "campaigns", campaignId, "characters", characterId), patch);
  };

  campaignsAPI.logEvent = async (campaignId, { icon, text }) => {
    const eventsRef = collection(db, "campaigns", campaignId, "events");
    await addDoc(eventsRef, { icon, text, createdAt: serverTimestamp() });
  };

  campaignsAPI.listenEvents = (campaignId, callback, onError, max = 200) => {
    const q = query(collection(db, "campaigns", campaignId, "events"), orderBy("createdAt", "desc"), limit(max));
    return onSnapshot(q, (snap) => {
      // a query vem do mais recente pro mais antigo; invertemos para
      // manter o mesmo contrato do backend local (mais antigo primeiro)
      const docs = [...snap.docs].reverse();
      callback(docs.map((d) => {
        const data = d.data();
        const date = data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date();
        return { id: d.id, icon: data.icon, text: data.text, date };
      }));
    }, (err) => {
      console.error("Falha ao ler histórico de eventos:", err);
      if (onError) onError(err);
    });
  };

  campaignsAPI.transferItem = async (campaignId, fromCharacterId, toCharacterId, itemId, quantity, limitsOn = false) => {
    const fromRef = doc(db, "campaigns", campaignId, "characters", fromCharacterId);
    const toRef = doc(db, "campaigns", campaignId, "characters", toCharacterId);

    return runTransaction(db, async (tx) => {
      const fromSnap = await tx.get(fromRef);
      const toSnap = await tx.get(toRef);
      if (!fromSnap.exists() || !toSnap.exists()) throw new Error("CHARACTER_NOT_FOUND");

      const fromData = fromSnap.data();
      const toData = toSnap.data();
      const result = computeTransfer(fromData.items || [], toData.items || [], itemId, quantity, limitsOn ? carryCapacity(toData) : null);
      if (!result) throw new Error("ITEM_NOT_FOUND");
      if (result.full) throw new Error("INVENTORY_FULL");
      if (result.unique) throw new Error("UNIQUE_ITEM");

      tx.update(fromRef, { items: result.fromItems });
      tx.update(toRef, { items: result.toItems });
      return result.moved;
    });
  };

  campaignsAPI.transferDrachmas = async (campaignId, fromCharacterId, toCharacterId, amount) => {
    const amt = Math.floor(Number(amount));
    if (!(amt >= 1)) throw new Error("BAD_AMOUNT");
    if (fromCharacterId === toCharacterId) throw new Error("SAME_CHARACTER");
    const fromRef = doc(db, "campaigns", campaignId, "characters", fromCharacterId);
    const toRef = doc(db, "campaigns", campaignId, "characters", toCharacterId);
    return runTransaction(db, async (tx) => {
      const fromSnap = await tx.get(fromRef), toSnap = await tx.get(toRef);
      if (!fromSnap.exists() || !toSnap.exists()) throw new Error("CHARACTER_NOT_FOUND");
      const have = Math.floor(Number(fromSnap.data().drachmas) || 0);
      if (have < amt) throw new Error("NO_DRACHMAS");
      tx.update(fromRef, { drachmas: have - amt });
      tx.update(toRef, { drachmas: Math.floor(Number(toSnap.data().drachmas) || 0) + amt, lastTransfer: { from: fromCharacterId, amount: amt, at: Date.now() } });
      return amt;
    });
  };

  campaignsAPI.ensureHermesStock = async (campaignId, now, stock) => runTransaction(db, async (tx) => { const ref=doc(db,"campaigns",campaignId),snap=await tx.get(ref); if(!snap.exists()) return null; const old=snap.data().hermesShop; if(old&&old.nextAt>now) return old; const ms=Math.min(43200,Math.max(1,Math.floor(+snap.data().hermesInterval)||300))*60000;const next={...stock,nextAt:now+ms}; tx.update(ref,{hermesShop:next}); return next; });
  campaignsAPI.buyHermesItem = async (campaignId,characterId,key,price) => runTransaction(db,async(tx)=>{const cr=doc(db,"campaigns",campaignId),hr=doc(db,"campaigns",campaignId,"characters",characterId),cs=await tx.get(cr),hs=await tx.get(hr);if(!cs.exists()||!hs.exists())throw new Error("SOLD_OUT");const shop=cs.data().hermesShop,offerIndex=shop?.items?.findIndex(x=>x.key===key)??-1,offer=offerIndex>=0?shop.items[offerIndex]:null;if(!offer||offer.sold||offer.price!==price)throw new Error("SOLD_OUT");const ch=hs.data();if((+ch.drachmas||0)<price)throw new Error("NO_DRACHMAS");const item=buildPercyItem(key);if(!item)throw new Error("ITEM_NOT_FOUND");if(item.unique&&(ch.items||[]).some(x=>x.key===key))throw new Error("UNIQUE_ITEM");tx.update(hr,{drachmas:(+ch.drachmas||0)-price,items:addPercyItem(ch.items||[],item)});tx.update(cr,{hermesShop:{...shop,lastSale:{key,characterId,price,offerIndex,soldAt:Date.now()},items:shop.items.map(x=>x.key===key?{...x,sold:true,soldTo:characterId}:x)}});return item.name;});  campaignsAPI.sellHermesItem = async (campaignId, characterId, itemId, qty) => runTransaction(db, async (tx) => { const hr = doc(db, "campaigns", campaignId, "characters", characterId), hs = await tx.get(hr); if (!hs.exists()) throw new Error("ITEM_GONE"); const ch = hs.data(), items = ch.items || [], i = items.findIndex(x => x.id === itemId); if (i < 0) throw new Error("ITEM_GONE"); const it = items[i], unit = sellValue(it); if (!unit) throw new Error("NOT_SELLABLE"); if (it.def?.equipped || it.equipped) throw new Error("EQUIPPED"); const have = Math.max(1, Number(it.quantity) || 1), n = Math.min(have, Math.max(1, Math.floor(+qty) || 1)), next = n >= have ? items.filter((_, k) => k !== i) : items.map((x, k) => k === i ? { ...x, quantity: have - n } : x), gain = unit * n; tx.update(hr, { drachmas: (+ch.drachmas || 0) + gain, items: next }); return { name: it.name, gain, n }; });  campaignsAPI.patchCampaign = async (campaignId, patch) => {
    await updateDoc(doc(db, "campaigns", campaignId), patch);
  };
  // reivindica um relógio automático da arena (hgAuto = presentes, hgNeeds = fome e sede): numa transação,
  // confere se já deu a hora e empurra o nextAt. Só UM cliente (narrador ou jogador) vence cada rodada.
  campaignsAPI.claimTick = async (campaignId, field, now) => {
    const ref = doc(db, "campaigns", campaignId);
    return runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return null;
      const cfg = snap.data()[field];
      if (!cfg || !cfg.on || !cfg.everyMin || now < cfg.nextAt) return null;
      const every = cfg.everyMin * 60000;
      tx.update(ref, { [field]: { ...cfg, nextAt: now + every } });
      return { prevNextAt: cfg.nextAt, every, cfg };
    });
  };
  // sorteio automático de presentes: vira a rodada E cria o paraquedas na MESMA transação. O id do presente é
  // "auto_<nextAt anterior>": as regras do Firestore só deixam um jogador criar o presente se esse id bater com a rodada
  // que ele acabou de virar (então não dá pra forjar presente fora da hora nem criar dois da mesma rodada).
  campaignsAPI.claimAutoDrop = async (campaignId, now, drop) => {
    const ref = doc(db, "campaigns", campaignId);
    return runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return null;
      const cfg = snap.data().hgAuto;
      if (!cfg || !cfg.on || !cfg.everyMin || now < cfg.nextAt) return null;
      const every = cfg.everyMin * 60000;
      tx.update(ref, { hgAuto: { ...cfg, nextAt: now + every } });
      tx.set(doc(db, "campaigns", campaignId, "drops", `auto_${cfg.nextAt}`), { ...drop, auto: true, createdAt: serverTimestamp() });
      return { prevNextAt: cfg.nextAt, every, cfg };
    });
  };
  campaignsAPI.ensureDivineMission = async (campaignId, now, candidate) => runTransaction(db, async (tx) => {
    const ref=doc(db,"campaigns",campaignId), snap=await tx.get(ref); if(!snap.exists()) return null;
    const old=snap.data().divineMission; if(old?.mission && old.nextAt>now) return old;
    const intervalMinutes=Math.min(43200,Math.max(1,Number(old?.intervalMinutes)||(Number(old?.intervalHours)||0)*60||Number(candidate.intervalMinutes)||(Number(candidate.intervalHours)||0)*60||360));
    const next={mission:candidate.mission,intervalMinutes,postedAt:now,nextAt:now+intervalMinutes*60000,completed:false,...(candidate.mission.parts?{done:{}}:{})};
    tx.update(ref,{divineMission:next}); return next;
  });
  campaignsAPI.claimDivineMission = async (campaignId, characterId, missionId, actionText) => runTransaction(db, async (tx) => {
    const cr=doc(db,"campaigns",campaignId), hr=doc(db,"campaigns",campaignId,"characters",characterId), cs=await tx.get(cr), hs=await tx.get(hr);
    if(!cs.exists()||!hs.exists()) throw new Error("MISSION_GONE");
    const state=cs.data().divineMission, mission=state?.mission;
    if(!state||state.completed||!mission||mission.id!==missionId) throw new Error("MISSION_GONE");
    const tier=MISSION_TIERS[mission.tier], words=(String(actionText||"").match(/\p{L}+/gu)||[]).length;
    if(!tier||words<tier.minLetters) throw new Error("MISSION_TOO_SHORT");
    const ch=hs.data(), uid=getCurrentUid(), handle=getCurrentHandle();
    if((uid&&ch.creatorUid&&uid!==ch.creatorUid)||(!uid&&ch.creator&&handle&&ch.creator.toLowerCase()!==handle.toLowerCase())) throw new Error("NOT_OWNER");
    const reward=tier.reward, name=escapeHtml(ch.fullName||"semideus"), player=escapeHtml(handle||ch.creator||"jogador");
    const eventText=`<b>${player}</b> concluiu a missão divina <b>${escapeHtml(mission.title)}</b> de ${escapeHtml(mission.godName)} (${tier.label}) com <b>${name}</b> e recebeu <b>+${reward} dracmas</b>.<br><details><summary>missão, orientação e relato</summary><p><b>Missão:</b> ${escapeHtml(mission.task)}</p><p><b>Orientação:</b> ${escapeHtml(mission.guide)}</p><blockquote>${escapeHtml(String(actionText).slice(0,5000))}</blockquote></details>`;
    const ev=doc(collection(db,"campaigns",campaignId,"events"));
    tx.update(hr,{drachmas:(Number(ch.drachmas)||0)+reward});
    tx.update(cr,{divineMission:{...state,completed:true,completedAt:Date.now(),completedByCharacter:characterId,completedByName:ch.fullName||"semideus",reward}});
    tx.set(ev,{icon:mission.icon||"✨",text:eventText,createdAt:serverTimestamp()});
    return {reward,mission:mission.title};
  });
  campaignsAPI.claimJointPart = async (campaignId, characterId, missionId, part, text) => runTransaction(db, async (tx) => {
    const cr=doc(db,"campaigns",campaignId), charRef=(id)=>doc(db,"campaigns",campaignId,"characters",id);
    const cs=await tx.get(cr), hs=await tx.get(charRef(characterId));
    if(!cs.exists()||!hs.exists()) throw new Error("MISSION_GONE");
    const ch=hs.data(), uid=getCurrentUid();
    if(!uid||(ch.creatorUid&&uid!==ch.creatorUid)) throw new Error("NOT_OWNER");
    const plan=planJointPart(cs.data().divineMission,{missionId,part,characterId,character:ch,uid,text});
    const partners=[]; for(const id of plan.partners) partners.push(await tx.get(charRef(id)));
    tx.update(hs.ref,{drachmas:(Number(ch.drachmas)||0)+plan.pay});
    partners.filter((p)=>p.exists()).forEach((p)=>tx.update(p.ref,{drachmas:(Number(p.data().drachmas)||0)+plan.bonus}));
    tx.update(cr,{divineMission:plan.state});
    jointEvents(plan,part,text,getCurrentHandle()||ch.creator||"jogador",escapeHtml).forEach((e)=>tx.set(doc(collection(db,"campaigns",campaignId,"events")),{...e,createdAt:serverTimestamp()}));
    return {pay:plan.pay,bonus:plan.bonus};
  });
  // procura um usuário pelo @nome (coleção usernames, leitura pública)
  campaignsAPI.findUserByHandle = async (handle) => {
    const { getDoc } = await getFirestoreFns();
    const snap = await getDoc(doc(db, "usernames", handle.trim().toLowerCase()));
    if (!snap.exists()) return null;
    const d = snap.data();
    return { uid: d.uid, handle: d.display || handle.trim() };
  };

  // ---- sistema Percy Jackson: leitura-e-escrita atômica da ficha + fila de ataques (hits) ----
  const collOf = (kind) => (kind === "monster" ? "monsters" : "characters");
  // compara ignorando a ordem das chaves (o Firestore não preserva a ordem dos mapas)
  const sortKeys = (v) => Array.isArray(v) ? v.map(sortKeys)
    : v && v.constructor === Object ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])])) : v;
  const sameValue = (a, b) => JSON.stringify(sortKeys(a)) === JSON.stringify(sortKeys(b));
  campaignsAPI.mutateCharacter = async (campaignId, characterId, fn, kind) => {
    const ref = doc(db, "campaigns", campaignId, collOf(kind), characterId);
    return runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return null;
      const data = snap.data();
      const patch = fn(data);
      // trava de segurança: não gasta gravação se o patch não muda nada
      if (patch && Object.keys(patch).some((k) => !sameValue(patch[k], data[k]))) tx.update(ref, patch);
      return patch || null;
    });
  };

  // recompensas: monstro e fichas mudam na MESMA transação (não paga nem entrega duas vezes)
  campaignsAPI.bountyTx = async (campaignId, monsterId, ids, fn) => {
    const mref = doc(db, "campaigns", campaignId, "monsters", monsterId);
    return runTransaction(db, async (tx) => {
      const ms = await tx.get(mref);
      if (!ms.exists()) return false;
      const snaps = await Promise.all(ids.map((id) => tx.get(doc(db, "campaigns", campaignId, "characters", id))));
      const out = fn(ms.data(), snaps.filter((s) => s.exists()).map((s) => ({ ...s.data(), id: s.id })));
      if (!out) return false;
      tx.update(mref, out.monster);
      Object.entries(out.chars).forEach(([id, patch]) => tx.update(doc(db, "campaigns", campaignId, "characters", id), patch));
      return true;
    });
  };

  // ---- bestiário (monstros do narrador) ----
  campaignsAPI.createMonster = async (campaignId, data) => {
    const ref = await addDoc(collection(db, "campaigns", campaignId, "monsters"), { ...data, damage: 0, fx: [], cds: {}, revealed: data.revealed === true, createdAt: serverTimestamp() });
    return ref.id;
  };
  campaignsAPI.updateMonster = async (campaignId, monsterId, patch) => {
    await updateDoc(doc(db, "campaigns", campaignId, "monsters", monsterId), patch);
  };
  campaignsAPI.deleteMonster = async (campaignId, monsterId) => {
    await deleteDoc(doc(db, "campaigns", campaignId, "monsters", monsterId));
  };
  campaignsAPI.listenMonsters = (campaignId, callback) => {
    const q = query(collection(db, "campaigns", campaignId, "monsters"), orderBy("createdAt", "asc"));
    return onSnapshot(q, (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data(), isMonster: true }))), (err) => console.error("Falha ao ler o bestiário:", err));
  };

  campaignsAPI.createHit = async (campaignId, hit) => {
    await addDoc(collection(db, "campaigns", campaignId, "hits"), { ...hit, applied: false, createdAt: serverTimestamp() });
  };

  campaignsAPI.listenHits = (campaignId, callback) => {
    const q = query(collection(db, "campaigns", campaignId, "hits"), where("applied", "==", false));
    return onSnapshot(q, (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), (err) => console.error("Falha ao ler a fila de ataques:", err));
  };

  // aplica um hit e o marca como aplicado na MESMA transação (evita aplicar duas vezes)
  campaignsAPI.applyHit = async (campaignId, hitId, targetId, fn, kind) => {
    const hitRef = doc(db, "campaigns", campaignId, "hits", hitId);
    const charRef = doc(db, "campaigns", campaignId, collOf(kind), targetId);
    return runTransaction(db, async (tx) => {
      const hitSnap = await tx.get(hitRef);
      if (!hitSnap.exists() || hitSnap.data().applied) return false;
      const charSnap = await tx.get(charRef);
      if (charSnap.exists()) {
        const patch = fn(charSnap.data(), hitSnap.data());
        if (patch) tx.update(charRef, patch);
      }
      tx.update(hitRef, { applied: true, appliedBy: getCurrentUid() || "", appliedAt: Date.now() });
      return true;
    });
  };

  campaignsAPI.bulkPatchCharacters = async (campaignId, updates) => {
    const batch = writeBatch(db);
    updates.forEach(({ characterId, patch }) => {
      batch.update(doc(db, "campaigns", campaignId, "characters", characterId), patch);
    });
    await batch.commit();
  };

  campaignsAPI.applyBleeding = async (campaignId, characterId, now) => {
    const ref = doc(db, "campaigns", campaignId, "characters", characterId);
    return runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return null;
      const res = computeBleedTicks(snap.data(), now);
      if (!res) return null;
      tx.update(ref, res.patch);
      return res;
    });
  };

  // ---- Jogos Vorazes: Cornucópia (arena/cornucopia), presentes (drops) e reivindicação atômica ----
  campaignsAPI.listenArena = (campaignId, callback) => onSnapshot(collection(db, "campaigns", campaignId, "arena"),
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })).find((d) => d.id === "cornucopia") || null),
    (err) => console.error("Falha ao ler a Cornucópia:", err));
  // keepCurrent: completa só o que falta, lendo o estoque no servidor (o cache do navegador pode estar velho)
  campaignsAPI.seedCornucopia = async (campaignId, stock, keepCurrent = false) => {
    const ref = doc(db, "campaigns", campaignId, "arena", "cornucopia");
    if (!keepCurrent) { await setDoc(ref, { stock, resetAt: Date.now() }); return; }
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const cur = (snap.exists() && snap.data().stock) || {};
      if (Object.keys(stock).every((k) => cur[k] !== undefined)) return;
      tx.set(ref, { stock: { ...stock, ...cur }, resetAt: Date.now() });
    });
  };
  // não lê presentes já esgotados: escuta os que têm estoque + os pratos do banquete
  // (prato esgotado continua aparecendo como "acabou") e junta as duas listas
  campaignsAPI.listenDrops = (campaignId, callback) => {
    const col = collection(db, "campaigns", campaignId, "drops");
    const parts = [null, null];
    const createdMs = (d) => (d.createdAt && d.createdAt.toMillis ? d.createdAt.toMillis() : Date.now());
    const offs = [where("qty", ">", 0), where("kind", "==", "dish")].map((filter, i) =>
      onSnapshot(query(col, filter), (snap) => {
        parts[i] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        if (!parts[0] || !parts[1]) return;                 // espera as duas antes do primeiro desenho
        const all = new Map([...parts[0], ...parts[1]].map((d) => [d.id, d]));
        callback([...all.values()].sort((a, b) => createdMs(a) - createdMs(b)));
      }, (err) => console.error("Falha ao ler os presentes:", err)));
    return () => offs.forEach((off) => off());
  };
  campaignsAPI.createDrop = async (campaignId, drop) => {
    const ref = await addDoc(collection(db, "campaigns", campaignId, "drops"), { ...drop, createdAt: serverTimestamp() });
    return ref.id;
  };
  campaignsAPI.updateDrop = async (campaignId, dropId, patch) => { await updateDoc(doc(db, "campaigns", campaignId, "drops", dropId), patch); };
  campaignsAPI.deleteDrop = async (campaignId, dropId) => { await deleteDoc(doc(db, "campaigns", campaignId, "drops", dropId)); };
  // tira 1 unidade do estoque (Cornucópia) ou do presente e grava o patch da ficha, tudo numa transação:
  // vale quem reivindicar primeiro, e nunca passa do estoque
  campaignsAPI.claimLoot = async (campaignId, { col, id, key, characterId, fn, initial }) => {
    const srcRef = doc(db, "campaigns", campaignId, col, id);
    const chRef = doc(db, "campaigns", campaignId, "characters", characterId);
    return runTransaction(db, async (tx) => {
      const srcSnap = await tx.get(srcRef);
      const chSnap = await tx.get(chRef);
      if (!srcSnap.exists() || !chSnap.exists()) throw new Error("SOLD_OUT");
      const src = srcSnap.data();
      let srcPatch;
      if (col === "arena") {
        const stock = { ...(src.stock || {}) };
        if (stock[key] === undefined && initial !== undefined) stock[key] = initial;       // item novo, estoque salvo antes dele
        if (!(stock[key] > 0)) throw new Error("SOLD_OUT");
        stock[key] -= 1;
        srcPatch = { stock };
      } else {
        if (!(src.qty > 0)) throw new Error("SOLD_OUT");
        srcPatch = { qty: src.qty - 1 };
      }
      const patch = fn(chSnap.data(), src);
      tx.update(chRef, patch);
      tx.update(srcRef, srcPatch);
      return true;
    });
  };

  // ---- lista viva dos cartões: presença (quem está online) + contagem de fichas/jogadores ----
  // presence/{uid}: um documento por usuário, só ele escreve. campaignStats/{campaignId}: contagem mantida por quem abre a campanha.
  campaignsAPI.listenLive = (callback) => {
    let presence = [];
    let stats = {};
    const emit = () => callback({ presence, stats });
    const offP = onSnapshot(collection(db, "presence"), (snap) => {
      presence = snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
      emit();
    }, (err) => console.warn("Presença indisponível (publique as regras novas do README):", err && err.code));
    const offS = onSnapshot(collection(db, "campaignStats"), (snap) => {
      stats = {};
      snap.docs.forEach((d) => { stats[d.id] = d.data(); });
      emit();
    }, (err) => console.warn("Estatísticas indisponíveis (publique as regras novas do README):", err && err.code));
    return () => { offP(); offS(); };
  };

  // campaignId = campanha aberta agora (ou null ao voltar pra lista / sair da aba)
  let lastPresenceCampaign = null;
  campaignsAPI.heartbeat = async (campaignId) => {
    const uid = getCurrentUid();
    if (!uid) return;
    const now = Date.now();
    const data = { uid, handle: getCurrentHandle() || "", campaignId: campaignId || null, lastSeen: now };
    if (campaignId) { data.lastCampaignId = campaignId; data.lastCampaignAt = now; }
    else if (lastPresenceCampaign) { data.lastCampaignId = lastPresenceCampaign; data.lastCampaignAt = now; }
    lastPresenceCampaign = campaignId || lastPresenceCampaign;
    await setDoc(doc(db, "presence", uid), data, { merge: true });
  };

  // mantém campaignStats em dia a partir da lista de fichas (idempotente: se nada mudou, não escreve)
  const lastStatsSig = new Map();
  campaignsAPI.syncStats = async (campaignId, list) => {
    if (!getCurrentUid()) return;
    const players = {};
    list.forEach((c) => { const k = c.creatorUid || `h:${(c.creator || "?").toLowerCase()}`; players[k] = (players[k] || 0) + 1; });
    const sig = JSON.stringify([list.length, Object.keys(players).sort().map((k) => [k, players[k]])]);
    if (lastStatsSig.get(campaignId) === sig) return;
    lastStatsSig.set(campaignId, sig);
    try {
      await setDoc(doc(db, "campaignStats", campaignId), { chars: list.length, players, updatedAt: Date.now() });
    } catch (err) { lastStatsSig.delete(campaignId); console.warn("Não foi possível atualizar as estatísticas:", err && err.code); }
  };

  campaignsAPI.updateCampaignInfo = async (campaignId, { name, description, imageFile, removeImage }) => {
    const patch = { name, description };
    if (imageFile) {
      const { dataUrl } = await compressImage(imageFile, 640, 0.72);
      patch.imageUrl = dataUrl;
    } else if (removeImage) {
      patch.imageUrl = "";
    }
    await updateDoc(doc(db, "campaigns", campaignId), patch);
  };

  campaignsAPI.deleteCharacter = async (campaignId, characterId) => {
    await deleteDoc(doc(db, "campaigns", campaignId, "characters", characterId));
  };

  // O Firestore não apaga subcoleções sozinho: apaga tudo em lotes e, por último, o documento da campanha
  // (as regras de apagar as subcoleções dependem de a campanha ainda existir).
  campaignsAPI.deleteCampaign = async (campaignId) => {
    for (const sub of ["characters", "events", "monsters", "hits", "arena", "drops"]) {
      const snap = await getDocsOf(collection(db, "campaigns", campaignId, sub));
      for (let i = 0; i < snap.docs.length; i += 400) {
        const batch = writeBatch(db);
        snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
    }
    try { await deleteDoc(doc(db, "campaignStats", campaignId)); } catch (e) { /* estatística órfã não atrapalha */ }
    await deleteDoc(doc(db, "campaigns", campaignId));
  };

  campaignsModeEl.textContent = "modo: online (Firebase)";
}

function initLocalBackend(){
  const CAMPAIGNS_KEY = "rl_local_campaigns";
  const charKey = (campaignId) => `rl_local_characters_${campaignId}`;
  const eventKey = (campaignId) => `rl_local_events_${campaignId}`;
  const hitKey = (campaignId) => `rl_local_hits_${campaignId}`;
  const monKey = (campaignId) => `rl_local_monsters_${campaignId}`;
  const channel = ("BroadcastChannel" in window) ? new BroadcastChannel("reverse_life_campaigns") : null;

  function readCampaigns(){ try { return JSON.parse(localStorage.getItem(CAMPAIGNS_KEY) || "[]"); } catch { return []; } }
  function writeCampaigns(list){ localStorage.setItem(CAMPAIGNS_KEY, JSON.stringify(list)); }
  function readCharacters(campaignId){ try { return JSON.parse(localStorage.getItem(charKey(campaignId)) || "[]"); } catch { return []; } }
  function writeCharacters(campaignId, list){ localStorage.setItem(charKey(campaignId), JSON.stringify(list)); }
  function readEvents(campaignId){ try { return JSON.parse(localStorage.getItem(eventKey(campaignId)) || "[]"); } catch { return []; } }
  function writeEvents(campaignId, list){ localStorage.setItem(eventKey(campaignId), JSON.stringify(list.slice(-1000))); }
  function readMonsters(campaignId){ try { return JSON.parse(localStorage.getItem(monKey(campaignId)) || "[]"); } catch { return []; } }
  function writeMonsters(campaignId, list){ localStorage.setItem(monKey(campaignId), JSON.stringify(list)); }
  function readHits(campaignId){ try { return JSON.parse(localStorage.getItem(hitKey(campaignId)) || "[]"); } catch { return []; } }
  function writeHits(campaignId, list){ localStorage.setItem(hitKey(campaignId), JSON.stringify(list.slice(-100))); }

  let campaignListeners = [];
  let characterListeners = {};
  let eventListeners = {};
  let hitListeners = {};
  let monsterListeners = {};

  function notifyCampaigns(){
    const list = readCampaigns();
    campaignListeners.forEach((cb) => cb(list));
  }
  function notifyCharacters(campaignId){
    const list = readCharacters(campaignId);
    (characterListeners[campaignId] || []).forEach((cb) => cb(list));
  }
  function notifyMonsters(campaignId){
    const list = readMonsters(campaignId).map((m) => ({ ...m, isMonster: true }));
    (monsterListeners[campaignId] || []).forEach((cb) => cb(list));
  }
  function notifyHits(campaignId){
    const list = readHits(campaignId).filter((h) => !h.applied);
    (hitListeners[campaignId] || []).forEach((cb) => cb(list));
  }
  function notifyEvents(campaignId){
    const list = readEvents(campaignId).map((e) => ({ ...e, date: new Date(e.ts) }));
    (eventListeners[campaignId] || []).forEach((cb) => cb(list));
  }

  if (channel) {
    channel.onmessage = (ev) => {
      const msg = ev.data || {};
      if (msg.type === "campaign") notifyCampaigns();
      if (msg.type === "character") notifyCharacters(msg.campaignId);
      if (msg.type === "event") notifyEvents(msg.campaignId);
      if (msg.type === "hit") notifyHits(msg.campaignId);
      if (msg.type === "monster") notifyMonsters(msg.campaignId);
    };
  }
  window.addEventListener("storage", (ev) => {
    if (ev.key === CAMPAIGNS_KEY) notifyCampaigns();
    else if (ev.key && ev.key.startsWith("rl_local_characters_")) {
      notifyCharacters(ev.key.slice("rl_local_characters_".length));
    } else if (ev.key && ev.key.startsWith("rl_local_events_")) {
      notifyEvents(ev.key.slice("rl_local_events_".length));
    } else if (ev.key && ev.key.startsWith("rl_local_monsters_")) {
      notifyMonsters(ev.key.slice("rl_local_monsters_".length));
    } else if (ev.key && ev.key.startsWith("rl_local_hits_")) {
      notifyHits(ev.key.slice("rl_local_hits_".length));
    }
  });

  campaignsAPI.create = async ({ name, description, imageFile }) => {
    const creator = getCurrentHandle();
    const creatorUid = getCurrentUid();
    let imageUrl = "";
    if (imageFile) {
      const { dataUrl } = await compressImage(imageFile, 640, 0.72);
      imageUrl = dataUrl;
    }
    const id = `c_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const list = readCampaigns();
    list.unshift({ id, name, description, imageUrl, creator, creatorUid, createdAt: Date.now() });
    writeCampaigns(list);
    notifyCampaigns();
    if (channel) channel.postMessage({ type: "campaign" });
    return id;
  };

  campaignsAPI.listen = (callback) => {
    campaignListeners.push(callback);
    callback(readCampaigns());
    return () => { campaignListeners = campaignListeners.filter((cb) => cb !== callback); };
  };

  campaignsAPI.createCharacter = async (campaignId, { fullName, gender, strength, weakness, photoFile, attrs, extra }) => {
    const creator = getCurrentHandle();
    const creatorUid = getCurrentUid();
    let photoUrl = "";
    if (photoFile) {
      const { dataUrl } = await compressImage(photoFile, 480, 0.72);
      photoUrl = dataUrl;
    }
    const id = `p_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const list = readCharacters(campaignId);
    list.push({ id, fullName, gender, strength, weakness, photoUrl, creator, creatorUid, damage: 0, injuries: "", items: [], sanity: 0, bleeding: null, attrs: attrs || null, ...(extra || {}), createdAt: Date.now() });
    writeCharacters(campaignId, list);
    notifyCharacters(campaignId);
    if (channel) channel.postMessage({ type: "character", campaignId });
    return id;
  };

  campaignsAPI.listenCharacters = (campaignId, callback) => {
    characterListeners[campaignId] = characterListeners[campaignId] || [];
    characterListeners[campaignId].push(callback);
    callback(readCharacters(campaignId));
    return () => {
      characterListeners[campaignId] = (characterListeners[campaignId] || []).filter((cb) => cb !== callback);
    };
  };

  campaignsAPI.patchCharacter = async (campaignId, characterId, patch) => {
    const list = readCharacters(campaignId);
    const idx = list.findIndex((c) => c.id === characterId);
    if (idx === -1) return;
    list[idx] = { ...list[idx], ...patch };
    writeCharacters(campaignId, list);
    notifyCharacters(campaignId);
    if (channel) channel.postMessage({ type: "character", campaignId });
  };

  campaignsAPI.updateCharacterInfo = async (campaignId, characterId, { fullName, gender, strength, weakness, photoFile, extra }) => {
    const patch = { fullName, gender, strength, weakness, ...(extra || {}) };
    if (photoFile) {
      const { dataUrl } = await compressImage(photoFile, 480, 0.72);
      patch.photoUrl = dataUrl;
    }
    await campaignsAPI.patchCharacter(campaignId, characterId, patch);
  };

  campaignsAPI.logEvent = async (campaignId, { icon, text }) => {
    const event = {
      id: `e_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      icon, text, ts: Date.now()
    };
    const list = readEvents(campaignId);
    list.push(event);
    writeEvents(campaignId, list);
    notifyEvents(campaignId);
    if (channel) channel.postMessage({ type: "event", campaignId });
  };

  campaignsAPI.listenEvents = (campaignId, callback, onError, max = 200) => {
    const wrapped = (list) => callback(list.slice(-max));
    wrapped.__orig = callback;
    eventListeners[campaignId] = eventListeners[campaignId] || [];
    eventListeners[campaignId].push(wrapped);
    wrapped(readEvents(campaignId).map((e) => ({ ...e, date: new Date(e.ts) })));
    return () => {
      eventListeners[campaignId] = (eventListeners[campaignId] || []).filter((cb) => cb !== wrapped);
    };
  };

  campaignsAPI.transferItem = async (campaignId, fromCharacterId, toCharacterId, itemId, quantity, limitsOn = false) => {
    const list = readCharacters(campaignId);
    const fromIdx = list.findIndex((c) => c.id === fromCharacterId);
    const toIdx = list.findIndex((c) => c.id === toCharacterId);
    if (fromIdx === -1 || toIdx === -1) throw new Error("CHARACTER_NOT_FOUND");

    const result = computeTransfer(list[fromIdx].items || [], list[toIdx].items || [], itemId, quantity, limitsOn ? carryCapacity(list[toIdx]) : null);
    if (!result) throw new Error("ITEM_NOT_FOUND");
    if (result.full) throw new Error("INVENTORY_FULL");
    if (result.unique) throw new Error("UNIQUE_ITEM");

    list[fromIdx] = { ...list[fromIdx], items: result.fromItems };
    list[toIdx] = { ...list[toIdx], items: result.toItems };
    writeCharacters(campaignId, list);
    notifyCharacters(campaignId);
    if (channel) channel.postMessage({ type: "character", campaignId });
    return result.moved;
  };

  campaignsAPI.transferDrachmas = async (campaignId, fromCharacterId, toCharacterId, amount) => {
    const amt = Math.floor(Number(amount));
    if (!(amt >= 1)) throw new Error("BAD_AMOUNT");
    if (fromCharacterId === toCharacterId) throw new Error("SAME_CHARACTER");
    const list = readCharacters(campaignId);
    const fi = list.findIndex((c) => c.id === fromCharacterId), ti = list.findIndex((c) => c.id === toCharacterId);
    if (fi === -1 || ti === -1) throw new Error("CHARACTER_NOT_FOUND");
    const have = Math.floor(Number(list[fi].drachmas) || 0);
    if (have < amt) throw new Error("NO_DRACHMAS");
    list[fi] = { ...list[fi], drachmas: have - amt };
    list[ti] = { ...list[ti], drachmas: Math.floor(Number(list[ti].drachmas) || 0) + amt };
    writeCharacters(campaignId, list);
    notifyCharacters(campaignId);
    if (channel) channel.postMessage({ type: "character", campaignId });
    return amt;
  };

  // ---- sistema Percy Jackson (modo local) ----
  campaignsAPI.mutateCharacter = async (campaignId, characterId, fn, kind) => {
    const isMon = kind === "monster";
    const list = isMon ? readMonsters(campaignId) : readCharacters(campaignId);
    const idx = list.findIndex((c) => c.id === characterId);
    if (idx === -1) return null;
    const patch = fn(list[idx]);
    if (patch) {
      list[idx] = { ...list[idx], ...patch };
      if (isMon) { writeMonsters(campaignId, list); notifyMonsters(campaignId); if (channel) channel.postMessage({ type: "monster", campaignId }); }
      else { writeCharacters(campaignId, list); notifyCharacters(campaignId); if (channel) channel.postMessage({ type: "character", campaignId }); }
    }
    return patch || null;
  };
  campaignsAPI.bountyTx = async (campaignId, monsterId, ids, fn) => {
    const mon = readMonsters(campaignId).find((m) => m.id === monsterId);
    if (!mon) return false;
    const out = fn(mon, readCharacters(campaignId).filter((c) => ids.includes(c.id)));
    if (!out) return false;
    await campaignsAPI.mutateCharacter(campaignId, monsterId, () => out.monster, "monster");
    for (const [id, patch] of Object.entries(out.chars)) await campaignsAPI.mutateCharacter(campaignId, id, () => patch);
    return true;
  };
  // ---- bestiário (modo local) ----
  campaignsAPI.createMonster = async (campaignId, data) => {
    const list = readMonsters(campaignId);
    const id = `mo_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    list.push({ ...data, id, damage: 0, fx: [], cds: {}, revealed: data.revealed === true, createdAt: Date.now() });
    writeMonsters(campaignId, list);
    notifyMonsters(campaignId);
    if (channel) channel.postMessage({ type: "monster", campaignId });
    return id;
  };
  campaignsAPI.updateMonster = async (campaignId, monsterId, patch) => {
    await campaignsAPI.mutateCharacter(campaignId, monsterId, () => patch, "monster");
  };
  campaignsAPI.deleteMonster = async (campaignId, monsterId) => {
    writeMonsters(campaignId, readMonsters(campaignId).filter((m) => m.id !== monsterId));
    notifyMonsters(campaignId);
    if (channel) channel.postMessage({ type: "monster", campaignId });
  };
  campaignsAPI.listenMonsters = (campaignId, callback) => {
    monsterListeners[campaignId] = monsterListeners[campaignId] || [];
    monsterListeners[campaignId].push(callback);
    callback(readMonsters(campaignId).map((m) => ({ ...m, isMonster: true })));
    return () => { monsterListeners[campaignId] = (monsterListeners[campaignId] || []).filter((cb) => cb !== callback); };
  };
  campaignsAPI.createHit = async (campaignId, hit) => {
    const list = readHits(campaignId);
    list.push({ ...hit, id: `h_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, applied: false, ts: Date.now() });
    writeHits(campaignId, list);
    notifyHits(campaignId);
    if (channel) channel.postMessage({ type: "hit", campaignId });
  };
  campaignsAPI.listenHits = (campaignId, callback) => {
    hitListeners[campaignId] = hitListeners[campaignId] || [];
    hitListeners[campaignId].push(callback);
    callback(readHits(campaignId).filter((h) => !h.applied));
    return () => { hitListeners[campaignId] = (hitListeners[campaignId] || []).filter((cb) => cb !== callback); };
  };
  campaignsAPI.applyHit = async (campaignId, hitId, targetId, fn, kind) => {
    const hits = readHits(campaignId);
    const hi = hits.findIndex((h) => h.id === hitId);
    if (hi === -1 || hits[hi].applied) return false;
    hits[hi] = { ...hits[hi], applied: true };
    writeHits(campaignId, hits);                       // marca primeiro: evita aplicar duas vezes
    await campaignsAPI.mutateCharacter(campaignId, targetId, (data) => fn(data, hits[hi]), kind);
    notifyHits(campaignId);
    if (channel) channel.postMessage({ type: "hit", campaignId });
    return true;
  };

  campaignsAPI.findUserByHandle = async (handle) => {
    let accs = [];
    try { accs = JSON.parse(localStorage.getItem("rl_local_accounts") || "[]"); } catch { accs = []; }
    const a = accs.find((x) => (x.handle || "").toLowerCase() === handle.trim().toLowerCase());
    return a ? { uid: a.uid, handle: a.handle } : null;
  };
  campaignsAPI.buyHermesItem = async (cid, characterId, key, price) => { const c=readCampaigns().find(x=>x.id===cid), shop=c?.hermesShop, offer=shop?.items?.find(x=>x.key===key); if(!offer||offer.sold||offer.price!==price) throw new Error("SOLD_OUT"); const chars=readCharacters(cid), i=chars.findIndex(x=>x.id===characterId); if(i<0) throw new Error("SOLD_OUT"); const ch=chars[i]; if((+ch.drachmas||0)<price) throw new Error("NO_DRACHMAS"); const item=buildPercyItem(key); if(item.unique&&(ch.items||[]).some(x=>x.key===key)) throw new Error("UNIQUE_ITEM"); chars[i]={...ch,drachmas:(+ch.drachmas||0)-price,items:addPercyItem(ch.items||[],item)}; writeCharacters(cid,chars); notifyCharacters(cid); await campaignsAPI.patchCampaign(cid,{hermesShop:{...shop,items:shop.items.map(x=>x.key===key?{...x,sold:true,soldTo:characterId}:x)}}); return item.name; };
  campaignsAPI.sellHermesItem = async (cid, characterId, itemId, qty) => { const chars = readCharacters(cid), k = chars.findIndex(x => x.id === characterId); if (k < 0) throw new Error("ITEM_GONE"); const ch = chars[k], items = ch.items || [], i = items.findIndex(x => x.id === itemId); if (i < 0) throw new Error("ITEM_GONE"); const it = items[i], unit = sellValue(it); if (!unit) throw new Error("NOT_SELLABLE"); if (it.def?.equipped || it.equipped) throw new Error("EQUIPPED"); const have = Math.max(1, Number(it.quantity) || 1), n = Math.min(have, Math.max(1, Math.floor(+qty) || 1)), next = n >= have ? items.filter((_, j) => j !== i) : items.map((x, j) => j === i ? { ...x, quantity: have - n } : x), gain = unit * n; chars[k] = { ...ch, drachmas: (+ch.drachmas || 0) + gain, items: next }; writeCharacters(cid, chars); notifyCharacters(cid); return { name: it.name, gain, n }; };
  campaignsAPI.ensureHermesStock = async (cid, now, stock) => { const c = readCampaigns().find(x => x.id === cid); if (c?.hermesShop?.nextAt > now) return c.hermesShop; const ms = Math.min(43200, Math.max(1, Math.floor(+c?.hermesInterval) || 300)) * 60000; const next = { ...stock, nextAt: now + ms }; await campaignsAPI.patchCampaign(cid, { hermesShop: next }); return next; };
  campaignsAPI.buyHermesItem = async (cid, characterId, key, price) => { const c = readCampaigns().find(x => x.id === cid), shop = c?.hermesShop, offer = shop?.items?.find(x => x.key === key); if (!offer || offer.sold || offer.price !== price) throw new Error("SOLD_OUT"); const chars = readCharacters(cid), i = chars.findIndex(x => x.id === characterId); if (i < 0) throw new Error("SOLD_OUT"); const ch = chars[i]; if ((+ch.drachmas || 0) < price) throw new Error("NO_DRACHMAS"); const item = buildPercyItem(key); if (item.unique && (ch.items||[]).some(x=>x.key===key)) throw new Error("UNIQUE_ITEM"); chars[i] = {...ch, drachmas:(+ch.drachmas||0)-price, items:addPercyItem(ch.items||[],item)}; writeCharacters(cid,chars); notifyCharacters(cid); await campaignsAPI.patchCampaign(cid,{hermesShop:{...shop,items:shop.items.map(x=>x.key===key?{...x,sold:true,soldTo:characterId}:x)}}); return item.name; };
  campaignsAPI.sellHermesItem = async (cid, characterId, itemId, qty) => { const chars = readCharacters(cid), k = chars.findIndex(x => x.id === characterId); if (k < 0) throw new Error("ITEM_GONE"); const ch = chars[k], items = ch.items || [], i = items.findIndex(x => x.id === itemId); if (i < 0) throw new Error("ITEM_GONE"); const it = items[i], unit = sellValue(it); if (!unit) throw new Error("NOT_SELLABLE"); if (it.def?.equipped || it.equipped) throw new Error("EQUIPPED"); const have = Math.max(1, Number(it.quantity) || 1), n = Math.min(have, Math.max(1, Math.floor(+qty) || 1)), next = n >= have ? items.filter((_, j) => j !== i) : items.map((x, j) => j === i ? { ...x, quantity: have - n } : x), gain = unit * n; chars[k] = { ...ch, drachmas: (+ch.drachmas || 0) + gain, items: next }; writeCharacters(cid, chars); notifyCharacters(cid); return { name: it.name, gain, n }; };
  campaignsAPI.ensureDivineMission = async (campaignId, now, candidate) => { const c=readCampaigns().find(x=>x.id===campaignId); if(!c) return null; const old=c.divineMission; if(old?.mission&&old.nextAt>now) return old; const intervalMinutes=Math.min(43200,Math.max(1,Number(old?.intervalMinutes)||(Number(old?.intervalHours)||0)*60||Number(candidate.intervalMinutes)||(Number(candidate.intervalHours)||0)*60||360)); const next={mission:candidate.mission,intervalMinutes,postedAt:now,nextAt:now+intervalMinutes*60000,completed:false,...(candidate.mission.parts?{done:{}}:{})}; await campaignsAPI.patchCampaign(campaignId,{divineMission:next}); return next; };
  campaignsAPI.claimDivineMission = async (campaignId, characterId, missionId, actionText) => { const campaigns=readCampaigns(),ci=campaigns.findIndex(x=>x.id===campaignId), chars=readCharacters(campaignId),hi=chars.findIndex(x=>x.id===characterId); if(ci<0||hi<0) throw new Error("MISSION_GONE"); const state=campaigns[ci].divineMission,mission=state?.mission,tier=mission&&MISSION_TIERS[mission.tier],letters=(String(actionText||"").match(/\p{L}+/gu)||[]).length; if(!state||state.completed||!mission||mission.id!==missionId) throw new Error("MISSION_GONE"); if(!tier||letters<tier.minLetters) throw new Error("MISSION_TOO_SHORT"); const ch=chars[hi],uid=getCurrentUid(),handle=getCurrentHandle(); if((uid&&ch.creatorUid&&uid!==ch.creatorUid)||(!uid&&ch.creator&&handle&&ch.creator.toLowerCase()!==handle.toLowerCase())) throw new Error("NOT_OWNER"); const reward=tier.reward,who=escapeHtml(handle||ch.creator||"jogador"),charName=escapeHtml(ch.fullName||"semideus"),txt=`<b>${who}</b> concluiu a missão divina <b>${escapeHtml(mission.title)}</b> de ${escapeHtml(mission.godName)} (${tier.label}) com <b>${charName}</b> e recebeu <b>+${reward} dracmas</b>.<br><details><summary>missão, orientação e relato</summary><p><b>Missão:</b> ${escapeHtml(mission.task)}</p><p><b>Orientação:</b> ${escapeHtml(mission.guide)}</p><blockquote>${escapeHtml(String(actionText).slice(0,5000))}</blockquote></details>`; chars[hi]={...ch,drachmas:(Number(ch.drachmas)||0)+reward}; writeCharacters(campaignId,chars); notifyCharacters(campaignId); await campaignsAPI.patchCampaign(campaignId,{divineMission:{...state,completed:true,completedAt:Date.now(),completedByCharacter:characterId,completedByName:ch.fullName||"semideus",reward}}); await campaignsAPI.logEvent(campaignId,{icon:mission.icon||"✨",text:txt}); return {reward,mission:mission.title}; };  campaignsAPI.claimJointPart = async (cid, characterId, missionId, part, text) => {
    const c = readCampaigns().find(x => x.id === cid), chars = readCharacters(cid), ch = chars.find(x => x.id === characterId);
    if (!c || !ch) throw new Error("MISSION_GONE");
    const handle = getCurrentHandle(), uid = getCurrentUid() || handle || "local";
    const plan = planJointPart(c.divineMission, { missionId, part, characterId, character: ch, uid, text });
    writeCharacters(cid, chars.map(x => {
      const add = x.id === characterId ? plan.pay : plan.partners.includes(x.id) ? plan.bonus : 0;
      return add ? { ...x, drachmas: (Number(x.drachmas) || 0) + add } : x;
    }));
    notifyCharacters(cid);
    await campaignsAPI.patchCampaign(cid, { divineMission: plan.state });
    for (const e of jointEvents(plan, part, text, handle || ch.creator || "jogador", escapeHtml)) await campaignsAPI.logEvent(cid, e);
    return { pay: plan.pay, bonus: plan.bonus };
  };
  campaignsAPI.patchCampaign = async (campaignId, patch) => {
    const list = readCampaigns();
    const idx = list.findIndex((c) => c.id === campaignId);
    if (idx === -1) return;
    list[idx] = { ...list[idx], ...patch };
    writeCampaigns(list);
    notifyCampaigns();
    if (channel) channel.postMessage({ type: "campaign" });
  };

  campaignsAPI.claimTick = async (campaignId, field, now) => {
    const c = readCampaigns().find((x) => x.id === campaignId);
    const cfg = c && c[field];
    if (!cfg || !cfg.on || !cfg.everyMin || now < cfg.nextAt) return null;
    const every = cfg.everyMin * 60000;
    await campaignsAPI.patchCampaign(campaignId, { [field]: { ...cfg, nextAt: now + every } });
    return { prevNextAt: cfg.nextAt, every, cfg };
  };
  campaignsAPI.claimAutoDrop = async (campaignId, now, drop) => {
    const claim = await campaignsAPI.claimTick(campaignId, "hgAuto", now);
    if (claim) await campaignsAPI.createDrop(campaignId, { ...drop, auto: true });
    return claim;
  };

  campaignsAPI.bulkPatchCharacters = async (campaignId, updates) => {
    const list = readCharacters(campaignId);
    updates.forEach(({ characterId, patch }) => {
      const idx = list.findIndex((c) => c.id === characterId);
      if (idx !== -1) list[idx] = { ...list[idx], ...patch };
    });
    writeCharacters(campaignId, list);
    notifyCharacters(campaignId);
    if (channel) channel.postMessage({ type: "character", campaignId });
  };

  campaignsAPI.applyBleeding = async (campaignId, characterId, now) => {
    const list = readCharacters(campaignId);
    const idx = list.findIndex((c) => c.id === characterId);
    if (idx === -1) return null;
    const res = computeBleedTicks(list[idx], now);
    if (!res) return null;
    list[idx] = { ...list[idx], ...res.patch };
    writeCharacters(campaignId, list);
    notifyCharacters(campaignId);
    if (channel) channel.postMessage({ type: "character", campaignId });
    return res;
  };

  // ---- Jogos Vorazes (modo local) ----
  const arenaKey = (cid) => `rl_local_arena_${cid}`;
  const dropKey = (cid) => `rl_local_drops_${cid}`;
  const readJson = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch { return d; } };
  let arenaListeners = {}, dropListeners = {};
  const notifyArena = (cid) => (arenaListeners[cid] || []).forEach((cb) => cb(readJson(arenaKey(cid), null)));
  const notifyDrops = (cid) => (dropListeners[cid] || []).forEach((cb) => cb(readJson(dropKey(cid), [])));
  const pingHg = (cid) => { notifyArena(cid); notifyDrops(cid); if (channel) channel.postMessage({ type: "hg", campaignId: cid }); };
  if (channel) { const prev = channel.onmessage; channel.onmessage = (ev) => { prev && prev(ev); const m = ev.data || {}; if (m.type === "hg") { notifyArena(m.campaignId); notifyDrops(m.campaignId); } }; }
  window.addEventListener("storage", (ev) => {
    if (ev.key && ev.key.startsWith("rl_local_arena_")) notifyArena(ev.key.slice("rl_local_arena_".length));
    if (ev.key && ev.key.startsWith("rl_local_drops_")) notifyDrops(ev.key.slice("rl_local_drops_".length));
  });
  campaignsAPI.listenArena = (cid, cb) => { (arenaListeners[cid] = arenaListeners[cid] || []).push(cb); cb(readJson(arenaKey(cid), null)); return () => { arenaListeners[cid] = (arenaListeners[cid] || []).filter((x) => x !== cb); }; };
  campaignsAPI.listenDrops = (cid, cb) => { (dropListeners[cid] = dropListeners[cid] || []).push(cb); cb(readJson(dropKey(cid), [])); return () => { dropListeners[cid] = (dropListeners[cid] || []).filter((x) => x !== cb); }; };
  campaignsAPI.seedCornucopia = async (cid, stock) => { localStorage.setItem(arenaKey(cid), JSON.stringify({ id: "cornucopia", stock, resetAt: Date.now() })); pingHg(cid); };
  campaignsAPI.createDrop = async (cid, drop) => {
    const id = `d_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    localStorage.setItem(dropKey(cid), JSON.stringify([...readJson(dropKey(cid), []), { ...drop, id, createdAt: Date.now() }])); pingHg(cid); return id;
  };
  campaignsAPI.updateDrop = async (cid, id, patch) => { localStorage.setItem(dropKey(cid), JSON.stringify(readJson(dropKey(cid), []).map((d) => (d.id === id ? { ...d, ...patch } : d)))); pingHg(cid); };
  campaignsAPI.deleteDrop = async (cid, id) => { localStorage.setItem(dropKey(cid), JSON.stringify(readJson(dropKey(cid), []).filter((d) => d.id !== id))); pingHg(cid); };
  campaignsAPI.claimLoot = async (cid, { col, id, key, characterId, fn, initial }) => {
    const chars = readCharacters(cid);
    const ci = chars.findIndex((c) => c.id === characterId);
    if (ci === -1) throw new Error("SOLD_OUT");
    let patchSrc;
    if (col === "arena") {
      const a = readJson(arenaKey(cid), null);
      if (a && a.stock[key] === undefined && initial !== undefined) a.stock[key] = initial;
      if (!a || !(a.stock[key] > 0)) throw new Error("SOLD_OUT");
      const patch = fn(chars[ci], a);                      // pode lançar (inventário cheio) antes de gastar o estoque
      a.stock = { ...a.stock, [key]: a.stock[key] - 1 };
      patchSrc = () => localStorage.setItem(arenaKey(cid), JSON.stringify(a));
      chars[ci] = { ...chars[ci], ...patch };
    } else {
      const drops = readJson(dropKey(cid), []);
      const di = drops.findIndex((d) => d.id === id);
      if (di === -1 || !(drops[di].qty > 0)) throw new Error("SOLD_OUT");
      const patch = fn(chars[ci], drops[di]);
      drops[di] = { ...drops[di], qty: drops[di].qty - 1 };
      patchSrc = () => localStorage.setItem(dropKey(cid), JSON.stringify(drops));
      chars[ci] = { ...chars[ci], ...patch };
    }
    patchSrc();
    writeCharacters(cid, chars);
    notifyCharacters(cid);
    if (channel) channel.postMessage({ type: "character", campaignId: cid });
    pingHg(cid);
    return true;
  };

  // ---- lista viva (local): presença por localStorage, contagem calculada direto das fichas ----
  const PRESENCE_KEY = "rl_local_presence";
  const readPresence = () => { try { return JSON.parse(localStorage.getItem(PRESENCE_KEY) || "{}"); } catch { return {}; } };
  let liveListeners = [];
  function emitLive(){
    const pres = Object.values(readPresence());
    const stats = {};
    readCampaigns().forEach((c) => {
      const chars = readCharacters(c.id);
      const players = {};
      chars.forEach((ch) => { const k = ch.creatorUid || `h:${(ch.creator || "?").toLowerCase()}`; players[k] = (players[k] || 0) + 1; });
      stats[c.id] = { chars: chars.length, players };
    });
    liveListeners.forEach((cb) => cb({ presence: pres, stats }));
  }
  campaignsAPI.listenLive = (callback) => {
    liveListeners.push(callback);
    emitLive();
    const onStorage = (ev) => { if (!ev.key || ev.key === PRESENCE_KEY || ev.key.startsWith("rl_local_characters_") || ev.key === CAMPAIGNS_KEY) emitLive(); };
    window.addEventListener("storage", onStorage);
    return () => { liveListeners = liveListeners.filter((cb) => cb !== callback); window.removeEventListener("storage", onStorage); };
  };
  let lastLocalPresenceCampaign = null;
  campaignsAPI.heartbeat = async (campaignId) => {
    const uid = getCurrentUid() || getCurrentHandle() || "local";
    const now = Date.now();
    const all = readPresence();
    const cur = { uid, handle: getCurrentHandle() || "", campaignId: campaignId || null, lastSeen: now, ...(all[uid] ? { lastCampaignId: all[uid].lastCampaignId, lastCampaignAt: all[uid].lastCampaignAt } : {}) };
    if (campaignId) { cur.lastCampaignId = campaignId; cur.lastCampaignAt = now; }
    else if (lastLocalPresenceCampaign) { cur.lastCampaignId = lastLocalPresenceCampaign; cur.lastCampaignAt = now; }
    lastLocalPresenceCampaign = campaignId || lastLocalPresenceCampaign;
    all[uid] = cur;
    localStorage.setItem(PRESENCE_KEY, JSON.stringify(all));
    emitLive();
  };
  campaignsAPI.syncStats = async () => {};

  campaignsAPI.updateCampaignInfo = async (campaignId, { name, description, imageFile, removeImage }) => {
    const patch = { name, description };
    if (imageFile) {
      const { dataUrl } = await compressImage(imageFile, 640, 0.72);
      patch.imageUrl = dataUrl;
    } else if (removeImage) {
      patch.imageUrl = "";
    }
    const list = readCampaigns();
    const idx = list.findIndex((c) => c.id === campaignId);
    if (idx === -1) return;
    list[idx] = { ...list[idx], ...patch };
    writeCampaigns(list);
    notifyCampaigns();
    if (channel) channel.postMessage({ type: "campaign" });
  };

  campaignsAPI.deleteCharacter = async (campaignId, characterId) => {
    writeCharacters(campaignId, readCharacters(campaignId).filter((c) => c.id !== characterId));
    notifyCharacters(campaignId);
    if (channel) channel.postMessage({ type: "character", campaignId });
    emitLive();
  };

  campaignsAPI.deleteCampaign = async (campaignId) => {
    Object.keys(localStorage).filter((k) => k.startsWith("rl_local_") && k.endsWith(`_${campaignId}`)).forEach((k) => localStorage.removeItem(k));
    writeCampaigns(readCampaigns().filter((c) => c.id !== campaignId));
    notifyCampaigns();
    if (channel) channel.postMessage({ type: "campaign" });
    emitLive();
  };

  campaignsModeEl.textContent = "modo: local (sem Firebase configurado — só entre abas deste navegador)";
}

(async function bootBackend(){
  if (isConfigured) {
    try {
      await initFirebaseBackend();
    } catch (err) {
      console.error("Falha ao iniciar backend de campanhas via Firebase, usando modo local:", err);
      initLocalBackend();
    }
  } else {
    initLocalBackend();
  }
})();

// ------------------------------------------------------------
// status de dano
// ------------------------------------------------------------
function damageStatus(damage){
  if (damage >= 100) return { label: "morto", cls: "status-morto", color: "var(--red-deep)" };
  if (damage >= 75) return { label: "estado crítico", cls: "status-critico", color: "var(--red-bright)" };
  if (damage >= 50) return { label: "muito ferido", cls: "status-muito-ferido", color: "var(--orange)" };
  if (damage >= 25) return { label: "ferido", cls: "status-ferido", color: "var(--yellow)" };
  return { label: "estável", cls: "status-estavel", color: "var(--ok)" };
}

function clampDamage(v, max = 100){
  return Math.max(0, Math.min(max, Math.round(v)));
}

function escapeHtml(str){
  const div = document.createElement("div");
  div.textContent = str || "";
  return div.innerHTML;
}

function describeError(err, fallback){
  if (err && err.message === "UNIQUE_ITEM") return "este item é único: só pode haver um por inventário.";
  if (err && err.message === "SOLD_OUT") return "acabou: alguém reivindicou esse item antes.";
  if (err && err.message === "NO_DRACHMAS") return "dracmas insuficientes para concluir esta compra.";
  if (err && err.message === "INVENTORY_FULL") return "o inventário não tem espaço suficiente (o limite de itens depende da Força).";
  const code = err && err.code;
  if (code === "permission-denied") {
    return "acesso negado pelo Firestore — confira se as regras foram atualizadas (ver README) e se você está logado.";
  }
  if (code === "unavailable") {
    return "sem conexão com o Firestore no momento. tente de novo em instantes.";
  }
  if (code) return `${fallback} (${code})`;
  if (err && err.message) return `${fallback} (${err.message})`;
  return `${fallback} tente novamente.`;
}

// ------------------------------------------------------------
// notificações (Web Notifications API)
//
// Como o site não usa um plano pago do Firebase, não há um
// servidor de push — então essas notificações só disparam
// enquanto o site estiver aberto em alguma aba (mesmo que em
// segundo plano), com a campanha em questão aberta nela. Não
// funcionam com o navegador/app totalmente fechado.
// ------------------------------------------------------------
const NOTIFY_MUTE_KEY = "rl_notifications_muted";

function isNotifyMuted(){
  return localStorage.getItem(NOTIFY_MUTE_KEY) === "1";
}
function setNotifyMuted(value){
  localStorage.setItem(NOTIFY_MUTE_KEY, value ? "1" : "0");
}

function canNotify(){
  return ("Notification" in window) && Notification.permission === "granted" && !isNotifyMuted();
}

// Mostra a notificação através do service worker sempre que possível —
// no Android (e em PWAs instalados de modo geral), o navegador não deixa
// usar "new Notification(...)" diretamente quando existe um service worker
// registrado; é preciso passar por registration.showNotification().
async function showAppNotification(title, options){
  if ("serviceWorker" in navigator) {
    try {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification(title, options);
      return true;
    } catch (err) {
      console.error("Falha ao mostrar notificação via service worker:", err);
    }
  }
  try {
    new Notification(title, options);
    return true;
  } catch (err) {
    console.error("Falha ao mostrar notificação:", err);
    return false;
  }
}

function refreshNotifyUI(){
  if (!notifyBtn) return;
  if (!("Notification" in window)) {
    notifyBtn.hidden = true;
    if (notifyTestBtn) notifyTestBtn.hidden = true;
    return;
  }
  const active = Notification.permission === "granted" && !isNotifyMuted();
  notifyBtn.textContent = active ? "🔔" : "🔕";
  notifyBtn.classList.toggle("is-active", active);
  notifyBtn.title = Notification.permission === "denied"
    ? "notificações bloqueadas — libere manualmente nas configurações do site no navegador"
    : (active ? "notificações ativadas — clique para silenciar" : "ativar notificações");

  if (notifyTestBtn) notifyTestBtn.hidden = Notification.permission !== "granted";
}

if (notifyBtn) {
  refreshNotifyUI();
  notifyBtn.addEventListener("click", async () => {
    if (!("Notification" in window)) return;

    if (Notification.permission === "denied") {
      showAlert("As notificações foram bloqueadas para este site. Para reativar, libere manualmente nas configurações de notificação do seu navegador.");
      return;
    }

    if (Notification.permission === "default") {
      const result = await Notification.requestPermission();
      if (result === "granted") {
        setNotifyMuted(false);
        showAppNotification("🔔 Reverse Life", {
          body: "Notificações ativadas — você será avisado sobre mudanças na sua ficha mesmo com a aba em segundo plano.",
          icon: "icons/icon-192.png"
        });
      }
      refreshNotifyUI();
      return;
    }

    // permissão do navegador já concedida — alterna o "mudo" interno do site
    setNotifyMuted(!isNotifyMuted());
    refreshNotifyUI();
  });
}

if (notifyTestBtn) {
  notifyTestBtn.addEventListener("click", async () => {
    if (!("Notification" in window)) {
      showAlert("Este navegador não suporta notificações (comum no Safari do iPhone/iPad fora do app instalado).");
      return;
    }
    if (Notification.permission !== "granted") {
      showAlert("Ative as notificações primeiro, clicando no sino.");
      return;
    }
    const ok = await showAppNotification("🧪 Teste — Reverse Life", {
      body: "Se você está vendo isso, o navegador consegue mostrar notificações deste site normalmente.",
      icon: "icons/icon-192.png"
    });
    if (!ok) {
      showAlert("Erro ao tentar mostrar a notificação de teste — veja o console (F12) para detalhes.");
    }
  });
}

function sendNotification(title, body){
  if (!canNotify()) return;
  if (!document.hidden) return; // a interface já mostra a mudança ao vivo; só notifica em segundo plano
  showAppNotification(title, {
    body,
    icon: "icons/icon-192.png",
    badge: "icons/icon-192.png",
    tag: `rl-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  });
}

// snapshot leve de cada personagem, usado só para comparar com a
// próxima atualização e detectar o que mudou
let previousCharacterStates = new Map();

function snapshotCharacterForNotify(c){
  return {
    damage: Math.max(0, Math.round(c.damage || 0)),
    max: maxDamageOf(c),
    insane: (c.sanity || 0) >= 100,
    bleeding: !!c.bleeding,
    hunger: c.hunger ?? 3,
    thirst: c.thirst ?? 3,
    itemIds: (c.items || []).map((it) => it.id)
  };
}

function isMineForNotify(character){
  const uid = getCurrentUid();
  const handle = getCurrentHandle();
  return !!(
    (uid && character.creatorUid && uid === character.creatorUid) ||
    (!character.creatorUid && handle && character.creator && handle.toLowerCase() === character.creator.toLowerCase())
  );
}

function checkForNotifications(newList){
  newList.forEach((character) => {
    const prev = previousCharacterStates.get(character.id);
    const curr = snapshotCharacterForNotify(character);

    if (prev) {
      const mine = isMineForNotify(character);

      // morte — vale pra qualquer um que tenha a campanha aberta, não só o dono
      if (prev.damage < curr.max && curr.damage >= curr.max) {
        if (isHunger(currentCampaign)) { try { fallenTributeFx(character); } catch (e) { console.warn("tela do tributo caído:", e); } }     // canhão + tela escura do tributo caído
        else if (currentCampaign?.percyEnabled && !character.isMonster) { try { deathScreen(character); } catch (e) { console.warn("tela do semideus caído:", e); } }
        sendNotification(`☠️ ${character.fullName} morreu`, "O personagem chegou ao limite de dano.");
      } else if (mine && curr.damage !== prev.damage) {
        if (curr.damage > prev.damage) {
          sendNotification(`🩸 ${character.fullName} sofreu dano`, `Dano subiu de ${prev.damage}% para ${curr.damage}%.`);
        } else {
          sendNotification(`💚 ${character.fullName} se recuperou`, `Dano caiu de ${prev.damage}% para ${curr.damage}%.`);
        }
      }

      if (mine) {
        if (curr.insane && !prev.insane) {
          sendNotification(`🌀 ${character.fullName} enlouqueceu`, "O personagem ficou insano.");
        }
        if (curr.bleeding && !prev.bleeding) {
          sendNotification(`🩸 ${character.fullName} está sangrando`, "Perde 5% de dano a cada 10 minutos por 1 hora.");
        }
        if (curr.hunger < prev.hunger) {
          sendNotification(
            curr.hunger === 0 ? `🍗 ${character.fullName} está com fome zerada!` : `🍗 fome de ${character.fullName} diminuiu`,
            `Agora em ${curr.hunger}/3.`
          );
        }
        if (curr.thirst < prev.thirst) {
          sendNotification(
            curr.thirst === 0 ? `💧 ${character.fullName} está com sede zerada!` : `💧 sede de ${character.fullName} diminuiu`,
            `Agora em ${curr.thirst}/3.`
          );
        }

        const newItemIds = curr.itemIds.filter((id) => !prev.itemIds.includes(id));
        if (newItemIds.length > 0) {
          const newItems = (character.items || []).filter((it) => newItemIds.includes(it.id));
          const names = newItems.map((it) => `${categoryIcon(it.category)} ${it.name}`).join(", ");
          sendNotification(`📦 novo item em ${character.fullName}`, names);
        }
      }
    }

    previousCharacterStates.set(character.id, curr);
  });
}

// ------------------------------------------------------------
// lista de campanhas
// ------------------------------------------------------------
let currentCampaign = null;
let combatSig = "null";
let unsubscribeCharacters = null;
let unsubscribeHits = null;
let lastHits = [];
let unsubscribeMonsters = null;
let unsubscribeArena = null;
let unsubscribeDrops = null;
let lastMonsters = [];
const bestiaryHost = document.getElementById("bestiarySection");
// painel do cenário da cena (logo abaixo das regras)
const sceneHost = document.createElement("section");
sceneHost.id = "scenePanel"; sceneHost.className = "scene-panel"; sceneHost.hidden = true;
rulesPanelEl.insertAdjacentElement("afterend", sceneHost);
const hermesHost = document.createElement('section'); hermesHost.id = 'hermesShop'; hermesHost.className = 'hermes-shop'; hermesHost.hidden = true; sceneHost.insertAdjacentElement('afterend', hermesHost);
const divineMissionHost = document.createElement('section'); divineMissionHost.id = 'divineMissionBoard'; divineMissionHost.className = 'divine-board'; divineMissionHost.hidden = true; hermesHost.insertAdjacentElement('afterend', divineMissionHost);
function renderBestiaryNow(){ renderBestiary(bestiaryHost, lastMonsters); renderCombat(); }
// monstros que o usuário pode ver: o narrador vê todos, os jogadores só os revelados
function visibleMonsters(){
  const narr = !!currentCampaign && isCurrentUserCampaignCreator(currentCampaign);
  return narr ? lastMonsters : lastMonsters.filter((m) => m.revealed);
}
let unsubscribeEvents = null;

// ------------------------------------------------------------
// diálogo de confirmação (exclusões) e aviso rápido
// ------------------------------------------------------------
const confirmModal = document.getElementById("confirmModal");
const confirmTitleEl = document.getElementById("confirmTitle");
const confirmMessageEl = document.getElementById("confirmMessage");
const confirmDetailEl = document.getElementById("confirmDetail");
const confirmErrorEl = document.getElementById("confirmError");
const confirmOkBtn = document.getElementById("confirmOk");
const confirmCancelBtn = document.getElementById("confirmCancel");

// Mostra um aviso e só executa `run` se a pessoa confirmar. Se `run` falhar, o aviso continua aberto com o erro.
// Resolve true quando a ação foi concluída, false se cancelou.
function confirmDialog({ title = "/bin/confirmar", message, detail = "", okText = "excluir", busyText = "excluindo...", run }){
  return new Promise((resolve) => {
    confirmTitleEl.textContent = title;
    confirmMessageEl.innerHTML = message;
    confirmDetailEl.innerHTML = detail;
    confirmErrorEl.textContent = "";
    confirmOkBtn.textContent = okText;
    confirmOkBtn.disabled = false;
    confirmCancelBtn.disabled = false;
    confirmModal.classList.remove("hidden");
    setTimeout(() => confirmCancelBtn.focus(), 50);   // foco no "cancelar": Enter acidental não apaga nada

    let busy = false;
    const close = (result) => {
      if (busy) return;
      confirmModal.classList.add("hidden");
      confirmOkBtn.removeEventListener("click", onOk);
      confirmCancelBtn.removeEventListener("click", onCancel);
      confirmModal.removeEventListener("click", onOverlay);
      document.removeEventListener("keydown", onKey);
      resolve(result);
    };
    const onCancel = () => close(false);
    const onOverlay = (ev) => { if (ev.target === confirmModal) close(false); };
    const onKey = (ev) => { if (ev.key === "Escape") close(false); };
    const onOk = async () => {
      if (busy) return;
      busy = true;
      confirmOkBtn.disabled = true;
      confirmCancelBtn.disabled = true;
      confirmErrorEl.textContent = busyText;
      try {
        await run();
        busy = false;
        close(true);
      } catch (err) {
        console.error("Falha na exclusão:", err);
        busy = false;
        confirmOkBtn.disabled = false;
        confirmCancelBtn.disabled = false;
        confirmErrorEl.textContent = describeError(err, "não foi possível excluir.");
      }
    };
    confirmOkBtn.addEventListener("click", onOk);
    confirmCancelBtn.addEventListener("click", onCancel);
    confirmModal.addEventListener("click", onOverlay);
    document.addEventListener("keydown", onKey);
  });
}

function showNotice(text){
  const el = document.createElement("div");
  el.className = "rl-notice";
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.classList.add("show"), 20);
  setTimeout(() => { el.classList.remove("show"); setTimeout(() => el.remove(), 400); }, 4800);
}

// ------------------------------------------------------------
// cartões da lista: sistema, jogadores/fichas, atividade e quem está online
// ------------------------------------------------------------
const ONLINE_WINDOW_MS = 420000;        // heartbeat a cada 3 min → "online" por até 7 min sem sinal
const HEARTBEAT_MS = 180000;
let liveData = { presence: [], stats: {} };
let lastCampaignList = [];
const cardRefs = new Map();             // campaignId -> elemento do cartão

function systemOf(campaign){
  if (isHunger(campaign)) return { key: "hunger", label: "Jogos Vorazes" };
  if (isPercy(campaign)) return { key: "percy", label: "Percy" };
  if (campaign.diceSystem === "d20") return { key: "d20", label: "D20" };
  return { key: "d6", label: "D6" };
}

function campaignCreatedMs(campaign){
  const c = campaign.createdAt;
  if (!c) return 0;
  if (typeof c.toMillis === "function") return c.toMillis();
  return Number(c) || 0;
}

function relTime(ms){
  const diff = Math.max(0, Date.now() - ms);
  const min = Math.floor(diff / 60000);
  if (min < 1) return "menos de 1 min";
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h`;
  const d = Math.floor(h / 24);
  return `${d} ${d === 1 ? "dia" : "dias"}`;
}

// presença + estatísticas de uma campanha, já calculadas pro cartão
function liveInfo(campaign){
  const now = Date.now();
  const online = liveData.presence.filter((p) => p.campaignId === campaign.id && p.lastSeen && now - p.lastSeen < ONLINE_WINDOW_MS);
  let lastMs = 0;
  liveData.presence.forEach((p) => {
    if (p.campaignId === campaign.id && p.lastSeen) lastMs = Math.max(lastMs, p.lastSeen);
    else if (p.lastCampaignId === campaign.id && p.lastCampaignAt) lastMs = Math.max(lastMs, p.lastCampaignAt);
  });
  const st = liveData.stats[campaign.id];
  return {
    online,
    lastMs,
    chars: st ? st.chars : null,
    players: st && st.players ? Object.keys(st.players).length : null
  };
}

function updateCardLive(card, campaign){
  const info = liveInfo(campaign);
  const dot = card.querySelector(".live-dot");
  const onlineEl = card.querySelector("[data-live-online]");
  const actEl = card.querySelector("[data-live-activity]");
  const nPlayers = card.querySelector("[data-live-players]");
  const nChars = card.querySelector("[data-live-chars]");

  const isOn = info.online.length > 0;
  dot.classList.toggle("on", isOn);
  onlineEl.textContent = isOn ? `${info.online.length} online` : "ninguém online";
  onlineEl.classList.toggle("on", isOn);
  card.title = isOn ? `online agora: ${info.online.map((p) => p.handle || "?").join(", ")}` : "";

  if (isOn) actEl.textContent = "ativa agora";
  else if (info.lastMs) actEl.textContent = `última atividade há ${relTime(info.lastMs)}`;
  else if (campaignCreatedMs(campaign)) actEl.textContent = `criada há ${relTime(campaignCreatedMs(campaign))}`;
  else actEl.textContent = "sem atividade registrada";

  nPlayers.textContent = info.players === null ? "–" : info.players;
  nChars.textContent = info.chars === null ? "–" : info.chars;
}

function refreshAllCardsLive(){
  lastCampaignList.forEach((c) => { const card = cardRefs.get(c.id); if (card) updateCardLive(card, c); });
}

function renderCampaignCard(campaign){
  const sys = systemOf(campaign);
  const card = document.createElement("div");
  card.className = "campaign-card";
  card.innerHTML = `
    <div class="campaign-card-media">
      ${campaign.imageUrl
        ? `<img class="campaign-card-img" src="${campaign.imageUrl}" alt="${escapeHtml(campaign.name)}">`
        : `<div class="campaign-card-img campaign-card-noimg">📖</div>`
      }
      <span class="sys-badge sys-${sys.key}">${sys.label}</span>
      <span class="live-dot" aria-hidden="true"></span>
    </div>
    <div class="campaign-card-body">
      <span class="campaign-card-name">${escapeHtml(campaign.name)}</span>
      <p class="campaign-card-desc">${escapeHtml(campaign.description)}</p>
      <div class="campaign-card-stats">
        <span><b data-live-players>–</b> jogadores</span>
        <span><b data-live-chars>–</b> fichas</span>
        <span class="live-online" data-live-online>ninguém online</span>
      </div>
      <span class="campaign-card-activity" data-live-activity></span>
      <span class="campaign-card-meta">narrador: ${escapeHtml(campaign.creator)}</span>
    </div>
  `;
  card.addEventListener("click", () => openCampaign(campaign));
  updateCardLive(card, campaign);
  return card;
}

(function watchCampaigns(){
  const tryListen = () => {
    if (!campaignsAPI.listen) { setTimeout(tryListen, 100); return; }
    campaignsAPI.listen((list) => {
      lastCampaignList = list;
      campaignGrid.innerHTML = "";
      cardRefs.clear();
      campaignEmpty.hidden = list.length > 0;
      list.forEach((campaign) => {
        const card = renderCampaignCard(campaign);
        cardRefs.set(campaign.id, card);
        campaignGrid.appendChild(card);
      });

      // se a campanha aberta foi atualizada (ex: imagem terminou de subir, ou
      // o sistema de fome/sede foi ligado/desligado), atualiza cabeçalho e fichas
      if (currentCampaign) {
        const updated = list.find((c) => c.id === currentCampaign.id);
        if (!updated) {
          // a campanha sumiu da lista: o narrador a excluiu
          const gone = currentCampaign;
          if (selfDeletedId !== gone.id) {
            leaveCampaignView();
            showNotice(`a campanha “${gone.name}” foi excluída pelo narrador.`);
          }
        } else {
          currentCampaign = updated;
          applySystemTheme(updated);
          setPassivesActive(HE.isHungerCampaign(updated));
          renderCampaignHeader(updated);
          renderNarratorsPanel(updated);
          renderCounter(lastCharacterList, isHunger(updated));
          renderRulesPanel(updated);
          renderScene(sceneHost, updated); renderHermesShop(); renderDivineMissions();
          refreshSanityTestBtn(updated);
          syncImpostor(characterGrid);
          applyCharacterFilter();
          renderBestiaryNow();
          renderArena();
        }
      }
    });
  };
  tryListen();
})();

// presença/estatísticas em tempo real: só escuta enquanto a lista de campanhas está na tela
// (cada sinal de presença é uma leitura para cada pessoa escutando)
let unsubscribeLive = null;
function startLive(){
  if (unsubscribeLive || campaignListView.hidden) return;
  if (!campaignsAPI.listenLive) { setTimeout(startLive, 100); return; }
  unsubscribeLive = campaignsAPI.listenLive((data) => { liveData = data; refreshAllCardsLive(); });
}
function stopLive(){
  if (unsubscribeLive) { unsubscribeLive(); unsubscribeLive = null; }
}
startLive();
setInterval(() => { if (!campaignListView.hidden) refreshAllCardsLive(); }, 30000);   // atualiza "há X min"

// "estou nesta campanha": avisa o servidor a cada 45 s enquanto a aba está visível
let presenceTimer = null;
let lastBeatAt = 0;
function beatPresence(){
  if (!campaignsAPI.heartbeat) return;
  const away = document.visibilityState === "hidden";
  const target = (!away && currentCampaign) ? currentCampaign.id : null;
  if (target) lastBeatAt = Date.now();
  campaignsAPI.heartbeat(target).catch(() => {});
}
function startPresence(){
  stopPresence(false);
  beatPresence();
  presenceTimer = setInterval(() => { if (document.visibilityState !== "hidden") beatPresence(); }, HEARTBEAT_MS);
}
function stopPresence(sendOffline = true){
  if (presenceTimer) { clearInterval(presenceTimer); presenceTimer = null; }
  if (sendOffline && campaignsAPI.heartbeat) campaignsAPI.heartbeat(null).catch(() => {});
}
// voltar pra aba só manda sinal se o último já venceu (alternar de janela não gera gravações)
document.addEventListener("visibilitychange", () => {
  if (currentCampaign && document.visibilityState !== "hidden" && Date.now() - lastBeatAt >= HEARTBEAT_MS) beatPresence();
});
window.addEventListener("pagehide", () => { if (currentCampaign) stopPresence(true); });

let hermesTimer = null;
function drawHermesStock(){
  const pool = PERCY_CATALOG.filter(x => x.price > 0), used = new Set(), items = [];
  const count = 7 + Math.floor(Math.random()*4);
  for(let i=0;i<count && used.size<pool.length;i++){
    const roll=Math.random(), tier=roll<.60?1:roll<.87?2:roll<.95?3:4;
    let choices=pool.filter(x=>x.tier===tier&&!used.has(x.key));
    if(!choices.length) choices=pool.filter(x=>!used.has(x.key));
    const base=choices[Math.floor(Math.random()*choices.length)]; used.add(base.key);
    // 10% de chance por item de SUPER OFERTA (30% a 45% off); o resto varia de -15% a +25%.
    // O teto de 45% mantém o preço acima da metade paga na revenda (sellValue), sem lucro infinito.
    const change=Math.random()<.10 ? -(30+Math.floor(Math.random()*16)) : Math.floor(Math.random()*41)-15, price=Math.max(1,Math.round(base.price*(100+change)/100));
    items.push({key:base.key,price,basePrice:base.price,discount:price<base.price,markup:price>base.price,sold:false});
  }
  return { items };
}
function offerBadge(offer){
  const off=Math.round((1-offer.price/offer.basePrice)*100), big=off>=30;
  return `<span class="hermes-sale${big?' is-super':''}">${big?'SUPER OFERTA':'OFERTA'}${off>0?` −${off}%`:''}</span>`;
}
function hermesFilterState(){
  if(!window.__hermesFilters) window.__hermesFilters={q:"",tier:"",category:"",available:false,character:""};
  return window.__hermesFilters;
}
function renderHermesShop(){
  if(!hermesHost || !currentCampaign || !isPercy(currentCampaign)){ if(hermesHost) hermesHost.hidden=true; if(hermesTimer) clearInterval(hermesTimer); return; }
  hermesHost.hidden=false;
  const shop=currentCampaign.hermesShop;
  if(!shop || shop.nextAt<=Date.now()){
    hermesHost.innerHTML='<div class="hermes-loading">🌀 Os mensageiros de Hermes estão trazendo uma nova leva…</div>';
    campaignsAPI.ensureHermesStock?.(currentCampaign.id,Date.now(),drawHermesStock()).catch(console.error); return;
  }
  const own=lastCharacterList.filter(ch=>isMineForNotify(ch));
  const avail=shop.items.filter(x=>!x.sold).length;
  const left=Math.max(0,shop.nextAt-Date.now()), hh=String(Math.floor(left/3600000)).padStart(2,'0'), mm=String(Math.floor(left%3600000/60000)).padStart(2,'0'), ss=String(Math.floor(left%60000/1000)).padStart(2,'0');
  const open=localStorage.getItem('rl_hermes_open')==='1', filters=hermesFilterState();
  if(!own.some(ch=>ch.id===filters.character)) filters.character=own[0]?.id||"";
  const categories=[...new Set(shop.items.map(o=>PERCY_BY_KEY[o.key]?.category).filter(Boolean))].sort();
  const categoryOptions=categories.map(c=>`<option value="${c}" ${filters.category===c?'selected':''}>${escapeHtml(ITEM_CATEGORIES[c]?.label||c)}</option>`).join('');
  const mode=filters.mode||'buy', isNarr=isCurrentUserCampaignCreator(currentCampaign), iv=Math.min(43200,Math.max(1,Math.floor(+currentCampaign.hermesInterval)||300));
  const modeSwitch=own.length?`<div class="hermes-modes" role="group" aria-label="Comprar ou vender"><button type="button" data-hermes-mode="buy" class="${mode==='buy'?'on':''}">Comprar</button><button type="button" data-hermes-mode="sell" class="${mode==='sell'?'on':''}">Vender <small>por metade do preço</small></button></div>`:'';
  const adminBox=isNarr?`<details class="hermes-admin" ${window.__hermesAdminOpen?'open':''}><summary>Tempo de cada leva: ${Math.floor(iv/60)} h ${iv%60} min</summary><div class="hermes-admin-row"><label>Horas<input type="number" id="hermesIvH" min="0" max="720" value="${Math.floor(iv/60)}"></label><label>Minutos<input type="number" id="hermesIvM" min="0" max="59" value="${iv%60}"></label><button type="button" id="hermesIvSave">salvar</button><button type="button" id="hermesIvRestart">salvar e reiniciar o relógio</button></div><small>Salvar vale para as próximas levas. Reiniciar também recomeça a contagem desta leva com o tempo exato definido.</small></details>`:'';
  hermesHost.innerHTML=`<details class="hermes-box" data-mode="${mode}" ${open?'open':''}><summary class="hermes-summary"><span class="hermes-sigil">☤</span><span class="hermes-summary-title"><b>O Empório de Hermes</b><small>Portas sempre abertas · Acampamento Meio-Sangue ou pela Íris</small></span><span class="hermes-summary-stock">${avail} ${avail===1?'peça disponível':'peças disponíveis'}</span><span class="hermes-summary-timer"><small>PRÓXIMA LEVA</small><b id="hermesCountdown">${hh}:${mm}:${ss}</b></span><span class="hermes-summary-action"><em class="hermes-closed-label">abrir</em><em class="hermes-open-label">recolher</em><i>▾</i></span></summary>
  <div class="hermes-content"><div class="hermes-lore">🪙 <span>Comerciantes, sátiros, ninfas e viajantes abastecem as prateleiras sem descanso.</span><span class="hermes-stock-note">Uma unidade por item · estoque compartilhado pela campanha</span></div>
  ${own.length?`<div class="hermes-purse"><div class="hermes-charpick"><label for="hermesCharacter">Comprar para</label><select id="hermesCharacter">${own.map(ch=>`<option value="${escapeHtml(ch.id)}" ${filters.character===ch.id?"selected":""}>${escapeHtml(ch.fullName)}</option>`).join('')}</select></div><div class="hermes-balance" aria-live="polite"><span class="hermes-coin" aria-hidden="true"></span><b id="hermesBalance">0</b><small>dracmas</small></div></div>`:`<p class="hermes-empty">Crie uma ficha Percy Jackson para comprar e receber itens por ela.</p>`}
  ${modeSwitch}${adminBox}<div class="hermes-filters"><label class="hermes-search-wrap"><span>⌕</span><input type="search" id="hermesSearch" placeholder="Buscar item pelo nome ou descrição…" value="${escapeHtml(filters.q)}"></label><select id="hermesCategory" aria-label="Filtrar por categoria"><option value="">Todas as categorias</option>${categoryOptions}</select><label class="hermes-available"><input type="checkbox" id="hermesAvailable" ${filters.available?'checked':''}> só disponíveis</label><div class="hermes-rarity-filters" role="group" aria-label="Filtrar raridade">${[['','todas'],['1','comuns'],['2','raros'],['3','lendários'],['4','especiais']].map(([v,l])=>`<button type="button" data-hermes-tier="${v}" class="${filters.tier===v?'on':''}">${l}</button>`).join('')}</div><small id="hermesResults"></small></div>
  <div class="hermes-grid" id="hermesGrid"></div><button type="button" class="hermes-collapse" data-hermes-close>▲ recolher o Empório</button></div></details>`;
  const grid=hermesHost.querySelector('#hermesGrid');
  const balanceOf=()=>Number(own.find(ch=>ch.id===hermesFilterState().character)?.drachmas)||0;
  const showBalance=()=>{const el=hermesHost.querySelector('#hermesBalance');if(!el)return;const id=hermesFilterState().character,seen=window.__hermesSeen||(window.__hermesSeen={}),to=balanceOf(),from=seen[id]??to;seen[id]=to;el.textContent=from;if(from===to)return;el.parentElement.classList.add(to<from?'spent':'gained');const start=performance.now(),step=now=>{const t=Math.min(1,(now-start)/900);el.textContent=Math.round(from+(to-from)*t);if(t<1)requestAnimationFrame(step);};requestAnimationFrame(step);};
  const renderSellShelf=()=>{
    const chId=hermesFilterState().character, ch=own.find(c=>c.id===chId), items=(ch?.items||[]).filter(it=>sellValue(it)>0);
    grid.innerHTML=items.length?items.map(it=>{const info=PERCY_BY_KEY[it.key],unit=sellValue(it),qty=Math.max(1,Number(it.quantity)||1),eq=!!(it.def?.equipped||it.equipped);return `<article class="hermes-card tier-${info.tier}"><div class="hermes-card-top"><span class="hermes-rarity"><i class="hermes-seal" aria-hidden="true"></i>${({1:'Comum',2:'Raro',3:'Lendário',4:'Especial'})[info.tier]}</span>${qty>1?`<span class="hermes-sale">×${qty}</span>`:''}</div><div class="hermes-icon">${categoryIcon(info.category)}</div><h3>${escapeHtml(it.name)}</h3><p>Hermes paga metade do preço original (${info.price}).</p><div class="hermes-card-foot"><div class="hermes-price">+${unit}<small> dracmas</small></div><div class="hermes-sell-btns"><button type="button" class="hermes-buy" data-hermes-sell="${escapeHtml(it.id)}" data-qty="1" ${eq?'disabled':''}>${eq?'equipado':'vender'}</button>${qty>1&&!eq?`<button type="button" class="hermes-buy" data-hermes-sell="${escapeHtml(it.id)}" data-qty="${qty}">todos (+${unit*qty})</button>`:''}</div></div></article>`;}).join(''):'<p class="hermes-no-results">Esta ficha não tem itens que o Empório compre. Itens equipados precisam ser desequipados antes, e itens sem preço de catálogo não são comprados.</p>';
    grid.querySelectorAll('[data-hermes-sell]').forEach(btn=>btn.addEventListener('click',async()=>{const it=(ch?.items||[]).find(x=>x.id===btn.dataset.hermesSell),n=Number(btn.dataset.qty)||1;if(!it)return;const gain=sellValue(it)*n;btn.disabled=true;try{await confirmDialog({title:'/bin/venda_empório',message:`Vender ${n>1?n+'× ':''}<b>${escapeHtml(it.name)}</b>?`,detail:`Hermes paga <b>${gain} dracmas</b>, metade do preço original. O item sai da ficha de <b>${escapeHtml(ch?.fullName||'personagem')}</b> e não volta às prateleiras. Esta venda não pode ser desfeita.`,okText:`vender por ${gain} 🪙`,busyText:'concluindo venda...',run:async()=>{const r=await campaignsAPI.sellHermesItem(currentCampaign.id,chId,it.id,n);logEvent('🪙',`<b>${escapeHtml(getCurrentHandle())}</b> vendeu <b>${escapeHtml(r.name)}</b>${r.n>1?` (×${r.n})`:''} da ficha de <b>${escapeHtml(ch?.fullName||'personagem')}</b> ao Empório de Hermes por <b>${r.gain} dracmas</b>.`);showNotice(`${r.name} vendido: +${r.gain} dracmas.`);}});}finally{btn.disabled=false;}}));
  };
  const renderShelf=()=>{
    const f=hermesFilterState(), q=f.q.trim().toLocaleLowerCase('pt-BR'); if(f.mode==='sell'){renderSellShelf();return;}
    const matches=shop.items.filter(offer=>{const it=PERCY_BY_KEY[offer.key];if(!it)return false;if(f.available&&offer.sold)return false;if(f.tier&&String(it.tier)!==f.tier)return false;if(f.category&&it.category!==f.category)return false;return !q||`${it.name} ${it.desc||''} ${ITEM_CATEGORIES[it.category]?.label||''}`.toLocaleLowerCase('pt-BR').includes(q);});
    grid.innerHTML=matches.length?matches.map(offer=>{const item=PERCY_BY_KEY[offer.key], detail=`<ul class="hermes-effects" aria-label="O que faz">${itemEffects(item).map(l=>`<li>${escapeHtml(l)}</li>`).join('')}</ul>`;return `<article class="hermes-card tier-${item.tier} ${offer.sold?'is-sold':''}" ${item.upgrade?`style="--c:${lookOf(item.upgrade)[0]}"`:''}><div class="hermes-card-top"><span class="hermes-rarity"><i class="hermes-seal" aria-hidden="true"></i>${({1:'Comum',2:'Raro',3:'Lendário',4:'Especial'})[item.tier]}</span>${offer.sold?'':offer.discount?offerBadge(offer):offer.markup?'<span class="hermes-markup">MERCADO EM ALTA</span>':''}</div><div class="hermes-icon">${item.upgrade?specialIcon(item.upgrade):categoryIcon(item.category)}</div><h3>${escapeHtml(item.name)}</h3>${detail}<p>${escapeHtml(item.desc||'Uma peça singular do mundo mitológico.')}</p>${offer.sold?'<span class="hermes-stamp">Levado</span>':''}<div class="hermes-card-foot"><div class="hermes-price">${offer.price}<small> dracmas</small>${offer.discount?`<del>${offer.basePrice}</del>`:''}</div><button type="button" class="hermes-buy" data-hermes-buy="${offer.key}" data-price="${offer.price}" ${offer.sold||!own.length||offer.price>balanceOf()?'disabled':''}>${offer.sold?'esgotado':own.length&&offer.price>balanceOf()?`faltam ${offer.price-balanceOf()}`:'comprar'}</button></div></article>`;}).join(''):'<p class="hermes-no-results">Nenhum item combina com esses filtros.</p>';
    hermesHost.querySelector('#hermesResults').textContent=`${matches.length} de ${shop.items.length} itens`;
    grid.querySelectorAll('[data-hermes-buy]').forEach(btn=>btn.addEventListener('click',async()=>{const chId=hermesHost.querySelector('#hermesCharacter')?.value;if(!chId)return;const character=own.find(ch=>ch.id===chId),item=PERCY_BY_KEY[btn.dataset.hermesBuy],price=Number(btn.dataset.price);btn.disabled=true;try{await confirmDialog({title:'/bin/compra_empório',message:`Comprar <b>${escapeHtml(item.name)}</b>?`,detail:`O custo é <b>${price} dracmas</b>. A ficha de <b>${escapeHtml(character?.fullName||'personagem')}</b> tem ${Number(character?.drachmas)||0} dracmas. Esta compra não pode ser desfeita.`,okText:`comprar por ${price} 🪙`,busyText:'concluindo compra...',run:async()=>{const nm=await campaignsAPI.buyHermesItem(currentCampaign.id,chId,btn.dataset.hermesBuy,price);logEvent('🪙',`<b>${escapeHtml(getCurrentHandle())}</b> comprou <b>${escapeHtml(nm)}</b> para <b>${escapeHtml(character?.fullName||'personagem')}</b> no Empório de Hermes por <b>${price} dracmas</b>.`);showNotice(`${nm} comprado e adicionado à ficha!`);}});}finally{btn.disabled=false;}}));
  };
  renderShelf();showBalance();
  hermesHost.querySelectorAll('[data-hermes-mode]').forEach(b=>b.addEventListener('click',()=>{hermesFilterState().mode=b.dataset.hermesMode;renderHermesShop();}));
  const adm=hermesHost.querySelector('.hermes-admin');adm?.addEventListener('toggle',()=>{window.__hermesAdminOpen=adm.open;});
  const saveIv=async(restart)=>{const h=Math.max(0,Math.floor(+hermesHost.querySelector('#hermesIvH').value)||0),m=Math.max(0,Math.floor(+hermesHost.querySelector('#hermesIvM').value)||0),t=h*60+m;if(t<1||t>43200){showNotice('Defina um tempo entre 1 minuto e 30 dias.');return;}const patch={hermesInterval:t};if(restart)patch.hermesShop={...currentCampaign.hermesShop,nextAt:Date.now()+t*60000};try{await campaignsAPI.patchCampaign(currentCampaign.id,patch);showNotice(`${restart?'Relógio reiniciado: ':'Próximas levas: '}${Math.floor(t/60)} h ${t%60} min.`);}catch(e){console.error(e);showNotice('Não foi possível salvar o tempo da leva.');}};
  hermesHost.querySelector('#hermesIvSave')?.addEventListener('click',()=>saveIv(false));
  hermesHost.querySelector('#hermesIvRestart')?.addEventListener('click',()=>saveIv(true));
  hermesHost.querySelector('#hermesCharacter')?.addEventListener('change',e=>{hermesFilterState().character=e.target.value;showBalance();renderShelf();});
  hermesHost.querySelector('#hermesSearch').addEventListener('input',e=>{hermesFilterState().q=e.target.value;renderShelf();});
  hermesHost.querySelector('#hermesCategory').addEventListener('change',e=>{hermesFilterState().category=e.target.value;renderShelf();});
  hermesHost.querySelector('#hermesAvailable').addEventListener('change',e=>{hermesFilterState().available=e.target.checked;renderShelf();});
  hermesHost.querySelectorAll('[data-hermes-tier]').forEach(b=>b.addEventListener('click',()=>{hermesFilterState().tier=b.dataset.hermesTier;hermesHost.querySelectorAll('[data-hermes-tier]').forEach(x=>x.classList.toggle('on',x===b));renderShelf();}));
  const details=hermesHost.querySelector('.hermes-box');details.addEventListener('toggle',()=>localStorage.setItem('rl_hermes_open',details.open?'1':'0'));
  hermesHost.querySelector('[data-hermes-close]').addEventListener('click',()=>{details.open=false;hermesHost.scrollIntoView({behavior:'smooth',block:'nearest'});});
  if(hermesTimer) clearInterval(hermesTimer); hermesTimer=setInterval(()=>{if(!currentCampaign?.hermesShop)return;const remain=Math.max(0,currentCampaign.hermesShop.nextAt-Date.now());if(!remain){renderHermesShop();return;}const h=String(Math.floor(remain/3600000)).padStart(2,'0'),m=String(Math.floor(remain%3600000/60000)).padStart(2,'0'),s=String(Math.floor(remain%60000/1000)).padStart(2,'0');const clock=hermesHost.querySelector('#hermesCountdown');if(clock)clock.textContent=`${h}:${m}:${s}`;},1000);
}
let divineMissionTimer=null;
// Sorteio único: cada missão, individual ou em conjunto, tem a mesma chance de sair.
const MISSION_POOL=[...Object.entries(DIVINE_MISSIONS).flatMap(([godId,list])=>list.map(pick=>({godId,...pick}))),...JOINT_MISSIONS];
function nextDivineMissionCandidate(intervalMinutes=360){
  const pick=MISSION_POOL[Math.floor(Math.random()*MISSION_POOL.length)], god=GODS.find(g=>g.id===pick.godId);
  return {intervalMinutes,mission:{id:`dm_${Date.now()}_${Math.random().toString(36).slice(2,8)}`,godId:god.id,godName:god.n,icon:god.ico,tier:pick.tier,title:pick.title,task:pick.task,...(pick.parts?{parts:pick.parts}:{guide:pick.guide})}};
}
function missionWordCount(value){return (String(value||"").match(/\p{L}+/gu)||[]).length;}
function godColor(id){return GODS.find(g=>g.id===id)?.color||'#d9b365';}
const GOD_MOTIF={zeus:'bolt',poseidon:'wave',hades:'mist',hecate:'mist',hipnos:'mist',morfeu:'mist',demeter:'leaf',dionisio:'leaf',ares:'ember',hefesto:'ember',apolo:'sun',iris:'rainbow',circe:'spark',afrodite:'spark',atena:'spark',hermes:'wind'};
function divineCelebrate(mission){
  const el=document.createElement('div');el.className='divine-celebrate';el.setAttribute('aria-hidden','true');el.style.setProperty('--god',godColor(mission.godId));
  el.innerHTML=`<span class="divine-celebrate-sigil">${mission.icon}</span>${Array.from({length:14},(_,i)=>`<i style="--x:${6+Math.random()*88}%;--d:${(i*.07).toFixed(2)}s"></i>`).join('')}`;
  document.body.appendChild(el);setTimeout(()=>el.remove(),2400);
}
function renderDivineMissions(){
  if(divineMissionTimer){clearInterval(divineMissionTimer);divineMissionTimer=null;}
  if(!divineMissionHost||!currentCampaign||!isPercy(currentCampaign)){if(divineMissionHost)divineMissionHost.hidden=true;return;}
  divineMissionHost.hidden=false;
  const state=currentCampaign.divineMission,narrator=isCurrentUserCampaignCreator(currentCampaign),intervalMinutes=Math.min(43200,Math.max(1,Number(state?.intervalMinutes)||(Number(state?.intervalHours)||6)*60)),intervalDays=Math.floor(intervalMinutes/1440),intervalHours=Math.floor(intervalMinutes%1440/60),intervalRemainder=intervalMinutes%60;
  const minimized=localStorage.getItem('rl_divine_board_minimized')==='1';
  const intervalControl=narrator?`<button type="button" class="divine-minimize divine-gear" id="divineGear" aria-label="Ajustar intervalo das missões" aria-expanded="${!!window.__divineGear}">⚙</button><div class="divine-interval" ${window.__divineGear?'':'hidden'}><span>nova missão a cada</span><label><input type="number" id="divineIntervalDays" min="0" max="30" step="1" value="${intervalDays}"> d</label><label><input type="number" id="divineIntervalHours" min="0" max="23" step="1" value="${intervalHours}"> h</label><label><input type="number" id="divineIntervalMinutes" min="0" max="59" step="1" value="${intervalRemainder}"> min</label></div>`:'';
  const header=`<div class="divine-board-head"><div><small>FAVORES DO OLIMPO</small><h2>Missões divinas</h2></div><div class="divine-board-tools">${intervalControl}<button type="button" class="divine-minimize" id="divineBoardToggle">${minimized?'expandir':'minimizar'} ${minimized?'⌄':'⌃'}</button></div></div>`;
  const bindHeader=()=>{
    bindDivineIntervalInputs();
    const gear=divineMissionHost.querySelector('#divineGear');
    gear?.addEventListener('click',()=>{window.__divineGear=!window.__divineGear;divineMissionHost.querySelector('.divine-interval').hidden=!window.__divineGear;gear.setAttribute('aria-expanded',String(window.__divineGear));});
    const toggle=divineMissionHost.querySelector('#divineBoardToggle');
    toggle?.addEventListener('click',()=>{const body=divineMissionHost.querySelector('.divine-board-content');body.hidden=!body.hidden;localStorage.setItem('rl_divine_board_minimized',body.hidden?'1':'0');toggle.innerHTML=`${body.hidden?'expandir':'minimizar'} ${body.hidden?'⌄':'⌃'}`;});
  };
  if(!state?.mission||state.nextAt<=Date.now()){
    divineMissionHost.innerHTML=`${header}<div class="divine-board-content" ${minimized?'hidden':''}><p class="divine-loading">✨ Os deuses estão escolhendo o próximo desafio…</p></div>`;bindHeader();
    campaignsAPI.ensureDivineMission?.(currentCampaign.id,Date.now(),nextDivineMissionCandidate(intervalMinutes)).catch(console.error);return;
  }
  const mission=state.mission,tier=MISSION_TIERS[mission.tier],left=Math.max(0,state.nextAt-Date.now()),hh=String(Math.floor(left/3600000)).padStart(2,'0'),mm=String(Math.floor(left%3600000/60000)).padStart(2,'0'),ss=String(Math.floor(left%60000/1000)).padStart(2,'0');
  const span=Math.max(1,state.nextAt-(state.postedAt||state.nextAt-intervalMinutes*60000)),pct=()=>Math.min(100,Math.max(0,(state.nextAt-Date.now())/span*100));
  const uid=getCurrentUid()||getCurrentHandle()||'local';
  if(mission.parts){
    divineMissionHost.innerHTML=`${header}<div class="divine-board-content" ${minimized?'hidden':''}>${jointCardHtml(state,{uid,color:godColor(mission.godId),esc:escapeHtml})}</div>`;
    const campaignId=currentCampaign.id;
    divineMissionHost.querySelectorAll('[data-joint-part]').forEach(b=>b.addEventListener('click',()=>openJointPart({
      esc:escapeHtml,godColor,describeError,notice:showNotice,
      ownCharacters:()=>lastCharacterList.filter(ch=>isMineForNotify(ch)),
      claim:(...args)=>campaignsAPI.claimJointPart(campaignId,...args),
    },mission,Number(b.dataset.jointPart))));
    const clock=divineMissionHost.querySelector('#divineCountdown');
    clock.textContent=`${hh}:${mm}:${ss}`;divineMissionHost.querySelector('#divineTimebar').style.width=`${pct()}%`;
  } else divineMissionHost.innerHTML=`${header}<div class="divine-board-content" ${minimized?'hidden':''}><article class="divine-mission ${mission.tier} motif-${GOD_MOTIF[mission.godId]||'spark'} ${state.completed?'is-done':''}" style="--god:${godColor(mission.godId)}"><span class="divine-sigil" aria-hidden="true">${mission.icon}</span><div class="divine-reward-seal"><b>+${tier.reward}</b><small>dracmas</small></div><p class="divine-god">${escapeHtml(mission.godName)} convoca os semideuses</p><h3>${escapeHtml(mission.title)}</h3><span class="divine-tier ${mission.tier}">${tier.label}</span><p class="divine-task">${escapeHtml(mission.task)}</p>${state.completed?`<p class="divine-completed">Realizada por <b>${escapeHtml(state.completedByName||'um semideus')}</b>. A recompensa já foi entregue.</p>`:`<button type="button" class="divine-open-mission" id="divineOpenMission">realizar missão</button>`}<footer class="divine-footer"><span>${state.completed?'próxima missão em':'renova em'}</span><b id="divineCountdown">${hh}:${mm}:${ss}</b><div class="divine-timebar"><i id="divineTimebar" style="width:${pct()}%"></i></div></footer></article></div>`;
  bindHeader();
  divineMissionHost.querySelector('#divineOpenMission')?.addEventListener('click',()=>openDivineMissionModal(mission,tier));
  divineMissionTimer=setInterval(()=>{if(!currentCampaign?.divineMission)return;const remain=Math.max(0,currentCampaign.divineMission.nextAt-Date.now());if(!remain){renderDivineMissions();return;}const h=String(Math.floor(remain/3600000)).padStart(2,'0'),m=String(Math.floor(remain%3600000/60000)).padStart(2,'0'),s=String(Math.floor(remain%60000/1000)).padStart(2,'0'),clock=divineMissionHost.querySelector('#divineCountdown');if(clock)clock.textContent=`${h}:${m}:${s}`;const bar=divineMissionHost.querySelector('#divineTimebar');if(bar)bar.style.width=`${pct()}%`;},1000);
}
function openDivineMissionModal(mission,tier){
  const own=lastCharacterList.filter(ch=>isMineForNotify(ch)),drafts=window.__divineMissionDrafts||(window.__divineMissionDrafts={}),key=`${currentCampaign.id}:${mission.id}`;
  let draft=drafts[key]||(drafts[key]={text:'',characterId:''});if(!own.some(ch=>ch.id===draft.characterId))draft.characterId=own[0]?.id||'';
  const overlay=document.createElement('div');overlay.className='divine-modal-overlay';overlay.setAttribute('role','presentation');
  overlay.innerHTML=`<section class="divine-modal" role="dialog" aria-modal="true" aria-labelledby="divineModalTitle"><header><div><small>${mission.icon} MISSÃO DE ${escapeHtml(mission.godName)}</small><h2 id="divineModalTitle">${escapeHtml(mission.title)}</h2></div><span class="divine-tier ${mission.tier}">${tier.icon} ${tier.label}</span><button type="button" class="divine-modal-x" aria-label="Fechar">×</button></header><div class="divine-modal-scroll"><p class="divine-modal-task">${escapeHtml(mission.task)}</p><details class="divine-guide" open><summary>ideias para interpretar a missão</summary><p>${escapeHtml(mission.guide)}</p></details><div class="divine-reward"><span>🏅 recompensa</span><b>+${tier.reward} dracmas</b><small>mínimo de ${tier.minLetters} palavras; só palavras formadas por letras contam</small></div>${own.length?`<div class="divine-submit"><label for="divineCharacter">Personagem</label><select id="divineCharacter">${own.map(ch=>`<option value="${escapeHtml(ch.id)}" ${draft.characterId===ch.id?'selected':''}>${escapeHtml(ch.fullName)} · ${Number(ch.drachmas)||0} dracmas</option>`).join('')}</select><label for="divineAction">Relato da ação</label><textarea id="divineAction" maxlength="5000" placeholder="Cole aqui a ação do seu personagem realizando a missão…">${escapeHtml(draft.text)}</textarea><div class="divine-wordbar" aria-hidden="true"><i style="width:${Math.min(100,missionWordCount(draft.text)/tier.minLetters*100)}%"></i></div><div class="divine-submit-foot"><small id="divineWordCount">${missionWordCount(draft.text)}/${tier.minLetters} palavras</small><button type="button" id="divineSubmit" ${missionWordCount(draft.text)<tier.minLetters?'disabled':''}>enviar relato ✨</button></div><p class="divine-modal-error" id="divineModalError" aria-live="polite"></p></div>`:`<p class="divine-empty">Crie uma ficha Percy Jackson para realizar a missão e receber as dracmas.</p>`}</div></section>`;
  overlay.style.setProperty('--god',godColor(mission.godId));document.body.appendChild(overlay);
  const close=()=>{overlay.remove();document.removeEventListener('keydown',onKey);};
  const onKey=e=>{if(e.key==='Escape')close();};
  overlay.querySelector('.divine-modal-x').addEventListener('click',close);overlay.addEventListener('click',e=>{if(e.target===overlay)close();});document.addEventListener('keydown',onKey);
  const input=overlay.querySelector('#divineAction');
  if(input){const count=overlay.querySelector('#divineWordCount'),button=overlay.querySelector('#divineSubmit');input.addEventListener('input',()=>{draft.text=input.value;const n=missionWordCount(input.value);count.textContent=`${n}/${tier.minLetters} palavras`;count.classList.toggle('ready',n>=tier.minLetters);overlay.querySelector('.divine-wordbar i').style.width=`${Math.min(100,n/tier.minLetters*100)}%`;button.disabled=n<tier.minLetters;});overlay.querySelector('#divineCharacter').addEventListener('change',e=>{draft.characterId=e.target.value;});button.addEventListener('click',async()=>{const n=missionWordCount(input.value);if(n<tier.minLetters)return;button.disabled=true;const error=overlay.querySelector('#divineModalError');error.textContent='Enviando relato e registrando a recompensa…';try{const result=await campaignsAPI.claimDivineMission(currentCampaign.id,draft.characterId,mission.id,input.value);close();divineCelebrate(mission);showNotice(`Missão concluída! +${result.reward} dracmas para sua ficha.`);renderDivineMissions();}catch(err){const messages={MISSION_TOO_SHORT:`O relato precisa ter pelo menos ${tier.minLetters} palavras formadas por letras.`,MISSION_GONE:'Esta missão já foi realizada ou foi substituída.',NOT_OWNER:'Você só pode concluir a missão com uma ficha sua.'};error.textContent=messages[err.message]||describeError(err,'não foi possível concluir a missão.');button.disabled=false;}});}
  overlay.querySelector('.divine-modal-x').focus();
}
function bindDivineIntervalInputs(){
  const fields=['#divineIntervalDays','#divineIntervalHours','#divineIntervalMinutes'].map(sel=>divineMissionHost.querySelector(sel));
  if(fields.some(field=>!field))return;
  const save=()=>setDivineInterval(Number(fields[0].value||0)*1440+Number(fields[1].value||0)*60+Number(fields[2].value||0));
  fields.forEach(input=>input.addEventListener('change',save));
}
function setDivineInterval(value){
  const intervalMinutes=Math.floor(Number(value));if(!currentCampaign)return;
  if(!Number.isFinite(intervalMinutes)||intervalMinutes<1||intervalMinutes>43200){showNotice('Escolha um intervalo entre 1 minuto e 30 dias.');return;}
  const divineMission={...(currentCampaign.divineMission||{}),intervalMinutes,nextAt:Date.now()+intervalMinutes*60000};
  campaignsAPI.patchCampaign(currentCampaign.id,{divineMission}).catch(err=>showNotice(describeError(err,'não foi possível alterar o intervalo.')));
}
function renderCampaignHeader(campaign){
  queueMicrotask(() => { if (combatSig !== JSON.stringify(campaign.combat || null)) { combatSig = JSON.stringify(campaign.combat || null); applyCharacterFilter(); } renderCombat(); });
  const canEdit = isCurrentUserCampaignCreator(campaign);
  const canDelete = isCampaignOwner(campaign);
  campaignHeaderEl.innerHTML = `
    ${campaign.imageUrl
      ? `<img class="campaign-header-img" src="${campaign.imageUrl}" alt="${escapeHtml(campaign.name)}">`
      : `<div class="campaign-header-img" style="display:flex;align-items:center;justify-content:center;font-size:44px;">📖</div>`
    }
    <div class="campaign-header-body">
      <h3 class="campaign-header-name">${escapeHtml(campaign.name)}</h3>
      <p class="campaign-header-desc">${escapeHtml(campaign.description)}</p>
      <span class="campaign-header-creator">narrador: ${escapeHtml(campaign.creator)}</span>
      ${canEdit ? `
        <div class="campaign-header-actions">
          <button class="btn-mini" data-action="edit-campaign">✎ editar campanha</button>
          ${canDelete ? `<button class="btn-mini btn-mini-danger" data-action="delete-campaign">🗑 excluir campanha</button>` : ""}
        </div>` : ""}
    </div>
  `;
  const editBtn = campaignHeaderEl.querySelector('[data-action="edit-campaign"]');
  if (editBtn) editBtn.addEventListener("click", () => openCampaignModal(campaign));
  const delBtn = campaignHeaderEl.querySelector('[data-action="delete-campaign"]');
  if (delBtn) delBtn.addEventListener("click", () => deleteCampaignFlow(campaign));
}

let selfDeletedId = null;   // evita o aviso "foi excluída" para quem acabou de excluir
function deleteCampaignFlow(campaign){
  const info = liveInfo(campaign);
  const nChars = lastCharacterList.length || info.chars || 0;
  const nPlayers = info.players || 0;
  return confirmDialog({
    title: "/bin/excluir_campanha",
    message: `Excluir a campanha <b>“${escapeHtml(campaign.name)}”</b>?`,
    detail: `⚠ Isso apaga <b>para todos</b>: ${nChars} ficha${nChars === 1 ? "" : "s"}${nPlayers ? ` (de ${nPlayers} jogador${nPlayers === 1 ? "" : "es"})` : ""}, o histórico, o bestiário/ameaças, a arena e os presentes. <b>Não é possível desfazer.</b>`,
    okText: "excluir campanha",
    run: async () => {
      selfDeletedId = campaign.id;
      try { await campaignsAPI.deleteCampaign(campaign.id); }
      catch (err) { selfDeletedId = null; throw err; }
      if (currentCampaign && currentCampaign.id === campaign.id) leaveCampaignView();
      showNotice(`campanha “${campaign.name}” excluída.`);
    }
  });
}

// ------------------------------------------------------------
// permissão compartilhada: "sou o narrador desta campanha?"
// ------------------------------------------------------------
// dono (quem criou a campanha): só ele nomeia e remove co-narradores
function isCampaignOwner(campaign){
  const uid = getCurrentUid();
  const handle = getCurrentHandle();
  return !!(
    (uid && campaign.creatorUid && uid === campaign.creatorUid) ||
    (!campaign.creatorUid && handle && campaign.creator && handle.toLowerCase() === campaign.creator.toLowerCase())
  );
}
// narrador = o dono OU um co-narrador nomeado por ele (mesmas funções, em toda a campanha)
function isCurrentUserCampaignCreator(campaign){
  const uid = getCurrentUid();
  if (uid && Array.isArray(campaign.narratorUids) && campaign.narratorUids.includes(uid)) return true;
  return isCampaignOwner(campaign);
}
// ------------------------------------------------------------
// painel de fome e sede (nível campanha) — liga/desliga e ações em massa
// ------------------------------------------------------------
async function bulkAdjustAll(statKey, delta, label, icon){
  if (!currentCampaign || !campaignsAPI.bulkPatchCharacters) return;
  const btnId = statKey === "hunger" ? "htBulkHungerMinus" : "htBulkThirstMinus";
  const btn = document.getElementById(btnId);
  const errorEl = document.getElementById("htError");
  const penaltyPct = currentCampaign.htDamagePenalty ?? 10;

  const updates = [];
  let penaltyCount = 0;
  const deaths = [];

  lastCharacterList.forEach((c) => {
    const current = c[statKey] ?? 3;
    const newValue = Math.max(0, Math.min(3, current + delta));
    const patch = {};
    let changed = false;

    if (newValue !== current) {
      patch[statKey] = newValue;
      changed = true;
    }

    // se já estava zerada e o narrador reduziu de novo, aplica a penalidade de dano
    if (delta < 0 && current === 0) {
      const maxD = maxDamageOf(c);
      const oldDamage = clampDamage(c.damage || 0, maxD);
      const newDamage = clampDamage(oldDamage + penaltyPct, maxD);
      if (newDamage !== oldDamage) {
        patch.damage = newDamage;
        changed = true;
        penaltyCount += 1;
        if (newDamage >= maxD && oldDamage < maxD) deaths.push(c.fullName);
      }
    }

    if (changed) updates.push({ characterId: c.id, patch });
  });

  if (updates.length === 0) return;

  if (btn) btn.disabled = true;
  try {
    await campaignsAPI.bulkPatchCharacters(currentCampaign.id, updates);
    logEvent(icon, `<b>${escapeHtml(getCurrentHandle())}</b> diminuiu ${label} de todas as fichas em 1.`);
    if (penaltyCount > 0) {
      logEvent(icon, `${penaltyCount} ficha${penaltyCount === 1 ? "" : "s"} já com ${label} zerada sofreu${penaltyCount === 1 ? "" : "ram"} +${penaltyPct}% de dano.`);
    }
    deaths.forEach((name) => logEvent("☠️", `<b>${escapeHtml(name)}</b> morreu.`));
  } catch (err) {
    console.error(`Falha ao ajustar ${label} em massa:`, err);
    if (errorEl) errorEl.textContent = describeError(err, `erro ao ajustar ${label} em massa.`);
  }
  if (btn) btn.disabled = false;
}

// ------------------------------------------------------------
// narradores da campanha: o dono nomeia co-narradores com as mesmas funções
// ------------------------------------------------------------
const narratorsEl = document.getElementById("campNarrators");
function renderNarratorsPanel(campaign){
  if (!narratorsEl) return;
  if (!campaign) { narratorsEl.hidden = true; narratorsEl.innerHTML = ""; return; }
  const owner = isCampaignOwner(campaign);
  const me = getCurrentUid();
  const co = campaign.coNarrators || [];
  const imCo = !owner && co.some((n) => n.uid === me);
  narratorsEl.hidden = false;
  narratorsEl.innerHTML = `
    <span class="narr-label">🎙️ narradores:</span>
    <span class="narr-chip owner" title="dono da campanha">${escapeHtml(campaign.creator || "?")} <small>dono</small></span>
    ${co.map((n) => `<span class="narr-chip">${escapeHtml(n.handle)}${owner ? ` <button class="narr-x" data-narr-del="${escapeHtml(n.uid)}" title="remover o cargo de narrador">✕</button>` : ""}</span>`).join("")}
    ${owner ? `<form class="narr-add" id="narrAddForm" autocomplete="off">
        <input type="text" id="narrAddInput" class="modal-input" maxlength="24" placeholder="@nome do usuário">
        <button class="btn-mini pz-use" type="submit">+ dar cargo de narrador</button>
      </form>` : ""}
    ${imCo ? `<button class="btn-mini" id="narrLeave">deixar de ser narrador</button>` : ""}
    <span class="narr-hint">${owner ? "Co-narradores têm as mesmas funções que você. Só você nomeia ou remove." : "Narradores têm acesso a todas as funções de administração da campanha."}</span>
    <span class="narr-err" id="narrErr"></span>`;
  const err = (m) => { const e = document.getElementById("narrErr"); if (e) e.textContent = m || ""; };
  const form = document.getElementById("narrAddForm");
  if (form) form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const raw = document.getElementById("narrAddInput").value.trim().replace(/^@/, "");
    if (raw.length < 2) { err("digite o @nome do usuário."); return; }
    err("procurando…");
    try {
      const u = await campaignsAPI.findUserByHandle(raw);
      if (!u) { err(`usuário "${raw}" não encontrado (ele precisa ter conta no site).`); return; }
      if (u.uid === campaign.creatorUid) { err("essa pessoa já é a dona da campanha."); return; }
      if (co.some((n) => n.uid === u.uid)) { err(`${u.handle} já é narrador.`); return; }
      await campaignsAPI.patchCampaign(campaign.id, {
        narratorUids: [...(campaign.narratorUids || []), u.uid],
        coNarrators: [...co, { uid: u.uid, handle: u.handle }],
      });
      logEvent("🎙️", `<b>${escapeHtml(getCurrentHandle())}</b> deu o cargo de <b>narrador</b> a <b>${escapeHtml(u.handle)}</b>.`);
      err("");
    } catch (e) { console.error("Falha ao nomear narrador:", e); err(describeError(e, "não foi possível nomear o narrador.")); }
  });
  narratorsEl.querySelectorAll("[data-narr-del]").forEach((b) => b.addEventListener("click", async () => {
    const uid = b.dataset.narrDel;
    const who = co.find((n) => n.uid === uid);
    if (!who || !await showConfirm(`Remover o cargo de narrador de ${who.handle}?`)) return;
    try {
      await campaignsAPI.patchCampaign(campaign.id, { narratorUids: (campaign.narratorUids || []).filter((u) => u !== uid), coNarrators: co.filter((n) => n.uid !== uid) });
      logEvent("🎙️", `<b>${escapeHtml(getCurrentHandle())}</b> removeu o cargo de narrador de <b>${escapeHtml(who.handle)}</b>.`);
    } catch (e) { err(describeError(e, "não foi possível remover.")); }
  }));
  const leave = document.getElementById("narrLeave");
  if (leave) leave.addEventListener("click", async () => {
    if (!await showConfirm("Deixar de ser narrador desta campanha? Só o dono poderá nomear você de novo.")) return;
    try {
      await campaignsAPI.patchCampaign(campaign.id, { narratorUids: (campaign.narratorUids || []).filter((u) => u !== me), coNarrators: co.filter((n) => n.uid !== me) });
      logEvent("🎙️", `<b>${escapeHtml(getCurrentHandle())}</b> deixou o cargo de narrador.`);
    } catch (e) { err(describeError(e, "não foi possível sair.")); }
  });
}

// ------------------------------------------------------------
// histórico de eventos da campanha
// ------------------------------------------------------------
function eventTimeLabel(date){
  return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

// ---- linha do tempo: tipo, filtros e agrupamento por dia ----
const EVENT_PAGE = 30;    // quantos eventos carregar de cada vez
const EVENT_MAX = 1000;   // teto de eventos carregados (o Firestore cobra por leitura)
const EVENT_CATEGORIES = {
  dice:   { label: "dados" },
  combat: { label: "combate" },
  items:  { label: "itens" },
  events: { label: "eventos" },
};
// categoria pelo ícone do evento; os ambíguos são resolvidos pelo texto em classifyEvent
//   dados   → rolagens avulsas (dado puro, testes de sanidade, fogueira e vasilha)
//   combate → uso de poderes, presentes e armas, defesas, dano, cura de dano, sangramento, fogo, convocados
//   itens   → uso de itens fora de combate, transferências, loja, ervas, munição, reivindicar da Cornucópia
//   eventos → tudo o que é administrativo ou do narrador (regras, cargos, ficha, energia, recargas, cenário...)
const EVENT_ICON_CATEGORY = {
  "🎲": "dice", "🪨": "dice",
  "🗡️": "combat", "⛓️": "combat", "👁️": "combat",
  "✨": "combat", "⚡": "combat", "🎁": "combat", "⚔️": "combat", "🛡️": "combat", "🧯": "combat", "🔥": "combat",
  "🩸": "combat", "💚": "combat", "☠️": "combat", "🩹": "combat", "👻": "combat", "💨": "combat",
  "⛔": "combat", "⏳": "combat", "🌀": "combat", "🥀": "combat",
  "🎒": "items", "🔁": "items", "💉": "items", "🍽️": "items", "🪙": "items", "🔧": "items", "🧪": "items",
  "🌿": "items", "🥣": "items", "🏹": "items", "🤢": "items", "🏺": "items",
  "↺": "events", "📦": "events", "🗑️": "events", "📝": "events", "🪂": "events",
};

function classifyEvent(ev){
  const icon = (ev.icon || "").replace(/\uFE0F/g, "");
  const text = String(ev.text || "").replace(/<[^>]*>/g, "");
  const key = Object.keys(EVENT_ICON_CATEGORY).find((k) => k.replace(/\uFE0F/g, "") === icon);
  let cat = key ? EVENT_ICON_CATEGORY[key] : null;

  // ícones usados para mais de um tipo de evento: o texto decide
  if (icon === "🎲") {
    if (/mas o teste falhou/.test(text)) cat = "combat";                  // poder ou ataque que falhou
  } else if (icon === "🌀") {
    if (/pediu um teste/.test(text)) cat = "dice";
    else if (/quebrou ou jogou fora/.test(text)) cat = "items";
  } else if (icon === "🔥") {
    if (/fogueira|faísca/.test(text)) cat = "dice";                       // fogueira é rolagem de sobrevivência
  } else if (icon === "💚") {
    if (/Energia Divina/.test(text) && !/% de dano/.test(text)) cat = "events";
    else cat = /recuperou|regenerou/.test(text) ? "combat" : "items";
  } else if (icon === "⏳") {
    cat = /gastou ação|aguardando aplicação/.test(text) ? "combat" : "events";
  } else if (icon === "💨") {
    if (/dispensado/.test(text)) cat = "events";                          // narrador dispensa um monstro
  } else if (icon === "🍽") {   // sem o seletor de emoji (U+FE0F), que já foi removido de "icon"
    cat = /consumiu/.test(text) ? "items" : "events";
  } else if (icon === "🏺") {
    cat = /reivindicou/.test(text) ? "items" : "events";
  } else if (icon === "💉") {
    cat = /definiu a cura/.test(text) ? "events" : "items";
  } else if (icon === "🪙") {
    cat = /ajustou os dracmas/.test(text) ? "events" : "items";
  } else if (icon === "🍗" || icon === "💧") {
    cat = /sofreu/.test(text) ? "combat" : "events";
  }

  if (cat) return cat;
  // ícone desconhecido (ex.: ícone de uma erva): decide pelo texto
  if (/\b(usou|misturou|consumiu)\b/.test(text)) return "items";
  if (/dano|morreu|sangr|derrotado|INSANO/.test(text)) return "combat";
  if (/\brolou\b|pediu um teste/.test(text)) return "dice";
  return "events";
}

let eventsAll = [];
let eventFilter = (() => { try { return localStorage.getItem("rl_event_filter") || "all"; } catch { return "all"; } })();
if (eventFilter !== "all" && !EVENT_CATEGORIES[eventFilter]) eventFilter = "all";
let eventLimit = EVENT_PAGE;

function startOfDay(d){ return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }

function eventDayLabel(date){
  const now = new Date();
  const diff = Math.round((startOfDay(now) - startOfDay(date)) / 86400000);
  if (diff <= 0) return "hoje";
  if (diff === 1) return "ontem";
  const opts = { weekday: "long", day: "numeric", month: "long" };
  if (date.getFullYear() !== now.getFullYear()) opts.year = "numeric";
  return date.toLocaleDateString("pt-BR", opts);
}

function updateEventFilterUi(counts, total){
  eventFilters.querySelectorAll("[data-event-filter]").forEach((btn) => {
    const f = btn.dataset.eventFilter;
    const on = f === eventFilter;
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    const n = btn.querySelector(".event-filter-n");
    if (n) n.textContent = String(f === "all" ? total : (counts[f] || 0));
  });
}

function drawEventLog(){
  const total = eventsAll.length;
  const counts = { dice: 0, combat: 0, items: 0, events: 0 };
  const tagged = eventsAll.map((ev) => {
    const cat = classifyEvent(ev);
    counts[cat]++;
    return { ev, cat };
  });
  updateEventFilterUi(counts, total);

  const visible = tagged.filter((t) => eventFilter === "all" || t.cat === eventFilter);
  const canLoadMore = total >= eventLimit && eventLimit < EVENT_MAX;

  eventList.innerHTML = "";
  eventCount.textContent = eventFilter === "all"
    ? `${total} evento${total === 1 ? "" : "s"}`
    : `${visible.length} de ${total} eventos`;
  eventMoreBtn.hidden = !canLoadMore;

  eventLogEmpty.hidden = visible.length > 0;
  if (!visible.length) {
    eventLogEmpty.textContent = total
      ? `nenhum evento de ${EVENT_CATEGORIES[eventFilter].label} entre os ${total} carregados.`
      : "nenhum evento registrado ainda.";
    return;
  }

  // mais recente primeiro, agrupado por dia
  let group = null, groupKey = "", groupCount = 0, groupHead = null;
  for (let i = visible.length - 1; i >= 0; i--) {
    const { ev, cat } = visible[i];
    const date = ev.date || new Date();
    const key = String(startOfDay(date));
    if (key !== groupKey) {
      if (groupHead) groupHead.querySelector("small").textContent = `${groupCount} evento${groupCount === 1 ? "" : "s"}`;
      groupKey = key; groupCount = 0;
      group = document.createElement("section");
      group.className = "event-day";
      groupHead = document.createElement("h3");
      groupHead.className = "event-day-head";
      groupHead.innerHTML = `<span>${eventDayLabel(date)}</span><small></small>`;
      group.appendChild(groupHead);
      eventList.appendChild(group);
    }
    groupCount++;
    const line = document.createElement("div");
    line.className = `tl-item tl-${cat}`;
    line.innerHTML = `
      <span class="tl-node" title="${EVENT_CATEGORIES[cat].label}"><span class="event-icon">${ev.icon || "•"}</span></span>
      <div class="tl-body">
        <span class="event-text">${ev.text || ""}</span>
        <span class="event-time">${eventTimeLabel(date)}</span>
      </div>
    `;
    group.appendChild(line);
  }
  if (groupHead) groupHead.querySelector("small").textContent = `${groupCount} evento${groupCount === 1 ? "" : "s"}`;
}

function renderEventLog(events){
  eventsAll = events || [];
  drawEventLog();
}

function subscribeEvents(){
  if (!currentCampaign) return;
  const campaignId = currentCampaign.id;
  const tryListen = () => {
    if (!currentCampaign || currentCampaign.id !== campaignId) return;
    if (!campaignsAPI.listenEvents) { setTimeout(tryListen, 100); return; }
    if (unsubscribeEvents) unsubscribeEvents();
    unsubscribeEvents = campaignsAPI.listenEvents(campaignId, renderEventLog, (err) => {
      eventsAll = [];
      eventList.innerHTML = "";
      eventCount.textContent = "0 eventos";
      eventMoreBtn.hidden = true;
      eventLogEmpty.hidden = false;
      eventLogEmpty.textContent = err && err.code === "permission-denied"
        ? "acesso negado pelo Firestore ao ler o histórico — confira se a regra da coleção /events foi publicada (ver README)."
        : "não foi possível carregar o histórico agora.";
    }, eventLimit);
  };
  tryListen();
}

eventFilters.addEventListener("click", (ev) => {
  const btn = ev.target.closest("[data-event-filter]");
  if (!btn) return;
  eventFilter = btn.dataset.eventFilter;
  try { localStorage.setItem("rl_event_filter", eventFilter); } catch { /* sem armazenamento: só não lembra */ }
  drawEventLog();
  eventLogBody.scrollTop = 0;
});

eventMoreBtn.addEventListener("click", () => {
  eventLimit = Math.min(EVENT_MAX, eventLimit + EVENT_PAGE);
  subscribeEvents();
});

// Registra um evento no histórico da campanha atual. Não interrompe a
// ação principal caso falhe (o histórico é um extra, não crítico).
// eventos iguais (mesma campanha, ícone e categoria) disparados juntos viram um só: 1 gravação em vez de várias
const LOG_WAIT = 1000, LOG_MAX_LINES = 20;
const logQueue = new Map();
function logEvent(icon, text){
  if (!currentCampaign || !campaignsAPI.logEvent) return;
  const campaignId = currentCampaign.id;
  const key = `${campaignId}|${icon}|${classifyEvent({ icon, text })}`;
  let group = logQueue.get(key);
  if (!group) {
    group = { campaignId, icon, lines: [], timer: setTimeout(() => flushLog(key), LOG_WAIT) };
    logQueue.set(key, group);
  }
  group.lines.push(text);
  if (group.lines.length >= LOG_MAX_LINES) flushLog(key);
}
function flushLog(key){
  const group = logQueue.get(key);
  if (!group) return;
  logQueue.delete(key);
  clearTimeout(group.timer);
  campaignsAPI.logEvent(group.campaignId, { icon: group.icon, text: group.lines.join("<br>") }).catch((err) => {
    console.error("Falha ao registrar evento no histórico:", err);
  });
}
// ao esconder ou fechar a aba, grava o que ainda está na fila
const flushAllLogs = () => [...logQueue.keys()].forEach(flushLog);
window.addEventListener("pagehide", flushAllLogs);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushAllLogs(); });

function logDamageEvent(oldDamage, newDamage, fullName, max = 100){
  if (newDamage === oldDamage) return;
  const handle = escapeHtml(getCurrentHandle());
  const name = escapeHtml(fullName);
  if (newDamage > oldDamage) {
    logEvent("🩸", `<b>${name}</b> sofreu +${newDamage - oldDamage}% de dano (aplicado por <b>${handle}</b>) — agora em ${newDamage}%.`);
  } else {
    logEvent("💚", `<b>${name}</b> recuperou ${oldDamage - newDamage}% de dano (aplicado por <b>${handle}</b>) — agora em ${newDamage}%.`);
  }
  if (newDamage >= max && oldDamage < max) {
    logEvent("☠️", `<b>${name}</b> morreu após o dano aplicado por <b>${handle}</b>.`);
  }
}

// Tema por sistema de jogo: grava o sistema da campanha aberta em <html data-system="...">.
// As paletas ficam no fim do style.css ("TEMA POR SISTEMA DE JOGO").
//   Percy Jackson → "percy" (azul-mar + dourado grego) · Jogos Vorazes → "hunger" (dourado)
//   D6 clássico e D20 comum → sem atributo (vermelho padrão)
function applySystemTheme(campaign){
  const sys = campaign ? (isPercy(campaign) ? "percy" : (isHunger(campaign) ? "hunger" : "")) : "";
  const root = document.documentElement;
  if (sys) root.dataset.system = sys;
  else delete root.dataset.system;
}

function openCampaign(campaign){
  currentCampaign = campaign;
  resetCombatTab();
  applySystemTheme(campaign);
  setPassivesActive(HE.isHungerCampaign(campaign));
  resetArenaData();
  renderCampaignHeader(campaign);
  renderNarratorsPanel(campaign);
  attrRollResults.clear();
  attrMenu = null;
  renderRulesPanel(campaign);
  renderScene(sceneHost, campaign); renderHermesShop(); renderDivineMissions();
  refreshSanityTestBtn(campaign);
  startBleedTimer();
  startPresence();
  campaignListView.hidden = true;
  campaignDetailView.hidden = false;
  stopLive();

  if (unsubscribeCharacters) unsubscribeCharacters();
  characterGrid.innerHTML = "";
  resetCharacterFilters();
  lastCharacterList = [];
  expandedCharacterIds.clear();
  previousCharacterStates = new Map();

  if (unsubscribeEvents) unsubscribeEvents();
  eventsAll = [];
  eventLimit = EVENT_PAGE;
  eventList.innerHTML = "";
  eventLogEmpty.hidden = false;
  eventLogEmpty.textContent = "nenhum evento registrado ainda.";
  eventCount.textContent = "0 eventos";
  eventMoreBtn.hidden = true;
  updateEventFilterUi({}, 0);

  const tryListen = () => {
    if (!campaignsAPI.listenCharacters) { setTimeout(tryListen, 100); return; }
    unsubscribeCharacters = campaignsAPI.listenCharacters(campaign.id, (list) => {
      if (campaignsAPI.syncStats && selfDeletedId !== campaign.id) campaignsAPI.syncStats(campaign.id, list);
      checkForNotifications(list);
      // Jogos Vorazes: quem perdeu (ou ganhou) vida desde o último retrato treme e mostra o número
      const hadList = lastCharacterList.length > 0;
      const oldDmg = new Map(lastCharacterList.map((c) => [c.id, c.damage || 0]));
      lastCharacterList = list;
      checkBleedingTicks();
      applyCharacterFilter();
      percyOnHits(lastHits);
      syncImpostor(characterGrid);
      if (hadList && isHunger(currentCampaign)) {
        const deltas = new Map();
        list.forEach((c) => { if (oldDmg.has(c.id)) { const d = Math.round((c.damage || 0) - oldDmg.get(c.id)); if (d) deltas.set(c.id, d); } });
        if (deltas.size) popDamages(deltas);
      }
      renderCounter(list, isHunger(currentCampaign));
      renderHermesShop(); renderDivineMissions();
      refreshMap();
    });
  };
  tryListen();

  // fila de ataques/efeitos entre fichas (sistema Percy Jackson)
  if (unsubscribeHits) { unsubscribeHits(); unsubscribeHits = null; }
  lastHits = [];
  const tryListenHits = () => {
    if (!campaignsAPI.listenHits) { setTimeout(tryListenHits, 100); return; }
    unsubscribeHits = campaignsAPI.listenHits(campaign.id, (list) => { lastHits = list; percyOnHits(list); });
  };
  tryListenHits();

  // bestiário (monstros do narrador)
  if (unsubscribeMonsters) { unsubscribeMonsters(); unsubscribeMonsters = null; }
  lastMonsters = [];
  renderBestiaryNow();
  const tryListenMonsters = () => {
    if (!campaignsAPI.listenMonsters) { setTimeout(tryListenMonsters, 100); return; }
    let lastDrainSig = "";
    unsubscribeMonsters = campaignsAPI.listenMonsters(campaign.id, (list) => {
      lastMonsters = list; renderBestiaryNow(); percyOnHits(lastHits);
      const sig = percyDrainSig();                         // Bidente: libera/trava o botão quando surge ou some uma criatura derrotada
      if (sig !== lastDrainSig) { lastDrainSig = sig; applyCharacterFilter(); }
    });
  };
  tryListenMonsters();

  // Jogos Vorazes: Cornucópia e presentes de patrocinadores
  if (unsubscribeArena) { unsubscribeArena(); unsubscribeArena = null; }
  if (unsubscribeDrops) { unsubscribeDrops(); unsubscribeDrops = null; }
  renderArena();
  const tryListenArena = () => {
    if (!campaignsAPI.listenArena) { setTimeout(tryListenArena, 100); return; }
    unsubscribeArena = campaignsAPI.listenArena(campaign.id, (doc) => setArenaData({ stock: doc, loaded: true }));
    unsubscribeDrops = campaignsAPI.listenDrops(campaign.id, (list) => setArenaData({ drops: list }));
  };
  tryListenArena();

  subscribeEvents();
}

function leaveCampaignView(){
  stopPresence(true);
  stopImpostor();
  if (unsubscribeCharacters) { unsubscribeCharacters(); unsubscribeCharacters = null; }
  if (unsubscribeEvents) { unsubscribeEvents(); unsubscribeEvents = null; }
  if (unsubscribeHits) { unsubscribeHits(); unsubscribeHits = null; }
  if (unsubscribeMonsters) { unsubscribeMonsters(); unsubscribeMonsters = null; }
  if (unsubscribeArena) { unsubscribeArena(); unsubscribeArena = null; }
  if (unsubscribeDrops) { unsubscribeDrops(); unsubscribeDrops = null; }
  resetArenaData();
  setPassivesActive(false);
  applySystemTheme(null);
  lastMonsters = [];
  if (bestiaryHost) { bestiaryHost.hidden = true; bestiaryHost.innerHTML = ""; }
  renderScene(sceneHost, null); renderDivineMissions();
  currentCampaign = null;
  renderCounter([], false);
  renderNarratorsPanel(null);
  renderArena();
  previousCharacterStates = new Map();
  sanityTestBtn.hidden = true;
  rulesPanelEl.hidden = true;
  rulesPanelEl.innerHTML = "";
  stopBleedTimer();
  campaignDetailView.hidden = true;
  campaignListView.hidden = false;
  startLive();
  refreshAllCardsLive();
}
backToCampaignsBtn.addEventListener("click", leaveCampaignView);

// ------------------------------------------------------------
// modal: criar campanha
// ------------------------------------------------------------
const campaignModalTitle = document.getElementById("campaignModalTitle");
const campaignSubmitText = document.getElementById("campaignSubmitText");
const campaignImageRemoveRow = document.getElementById("campaignImageRemoveRow");
const campaignImageRemove = document.getElementById("campaignImageRemove");
let editingCampaign = null;   // null = criando · objeto = editando a campanha aberta

function openCampaignModal(campaign = null){
  editingCampaign = campaign;
  campaignName.value = campaign ? campaign.name : "";
  campaignDesc.value = campaign ? (campaign.description || "") : "";
  campaignImage.value = "";
  campaignImageRemove.checked = false;
  if (campaign && campaign.imageUrl) {
    campaignImagePreview.querySelector("img").src = campaign.imageUrl;
    campaignImagePreview.hidden = false;
    campaignImageRemoveRow.hidden = false;
  } else {
    campaignImagePreview.hidden = true;
    campaignImageRemoveRow.hidden = true;
  }
  campaignModalTitle.textContent = campaign ? "/bin/editar_campanha" : "/bin/nova_campanha";
  campaignSubmitText.textContent = campaign ? "SALVAR ALTERAÇÕES" : "CRIAR CAMPANHA";
  campaignError.textContent = "";
  campaignModal.classList.remove("hidden");
  setTimeout(() => campaignName.focus(), 50);
}
function closeCampaignModal(){
  campaignModal.classList.add("hidden");
  editingCampaign = null;
}
// escolher uma imagem nova desmarca "remover imagem"
campaignImage.addEventListener("change", () => { if (campaignImage.files && campaignImage.files[0]) campaignImageRemove.checked = false; });
campaignImageRemove.addEventListener("change", () => {
  if (campaignImageRemove.checked) { campaignImage.value = ""; campaignImagePreview.hidden = true; }
  else if (editingCampaign && editingCampaign.imageUrl) { campaignImagePreview.querySelector("img").src = editingCampaign.imageUrl; campaignImagePreview.hidden = false; }
});

createCampaignBtn.addEventListener("click", async () => {
  const handle = await ensureHandle();
  if (!handle) return;
  openCampaignModal();
});
campaignModalClose.addEventListener("click", closeCampaignModal);

campaignSubmit.addEventListener("click", async () => {
  const name = campaignName.value.trim();
  const description = campaignDesc.value.trim();
  const imageFile = campaignImage.files && campaignImage.files[0];
  const editing = editingCampaign;

  if (name.length < 2) {
    campaignError.textContent = "dê um nome para a campanha.";
    return;
  }
  if (!(editing ? campaignsAPI.updateCampaignInfo : campaignsAPI.create)) {
    campaignError.textContent = "backend ainda não carregou, tente novamente em instantes.";
    return;
  }

  campaignSubmit.disabled = true;
  campaignError.textContent = editing ? "salvando..." : "criando campanha...";

  try {
    if (editing) {
      await campaignsAPI.updateCampaignInfo(editing.id, { name, description, imageFile, removeImage: campaignImageRemove.checked && !imageFile });
      const changes = [];
      if (name !== editing.name) changes.push(`o nome (de “${escapeHtml(editing.name)}” para “${escapeHtml(name)}”)`);
      if (description !== (editing.description || "")) changes.push("a descrição");
      if (imageFile) changes.push("a imagem"); else if (campaignImageRemove.checked && editing.imageUrl) changes.push("a imagem (removida)");
      if (changes.length) logEvent("✏️", `<b>${escapeHtml(getCurrentHandle())}</b> editou ${changes.join(", ")} da campanha.`);
    } else {
      await campaignsAPI.create({ name, description, imageFile });
    }
    campaignSubmit.disabled = false;
    closeCampaignModal();
  } catch (err) {
    console.error(editing ? "Falha ao editar campanha:" : "Falha ao criar campanha:", err);
    campaignSubmit.disabled = false;
    campaignError.textContent = describeError(err, editing ? "erro ao salvar a campanha." : "erro ao criar campanha.");
  }
});

// ------------------------------------------------------------
// modal: criar / editar personagem
// ------------------------------------------------------------
let editingCharacter = null; // null = criando novo · objeto = editando ficha existente
let percyCharCtl = null;     // escolha do parente divino (só campanhas Percy Jackson)

function setPercyForm(character){
  const on = isPercy(currentCampaign);
  const lab = (id) => document.querySelector(`label[for="${id}"]`);
  const weakRow = charWeakness.closest(".modal-input-row");
  lab("charStrength").textContent = on ? "personalidade" : "ponto forte";
  charStrength.placeholder = on ? "como o semideus age e pensa? ex.: leal, esquentado, curioso..." : "ex: força sobre-humana";
  charStrength.maxLength = on ? 140 : 80;
  lab("charWeakness").style.display = on ? "none" : "";
  weakRow.style.display = on ? "none" : "";
  let host = document.getElementById("percyCharBlock");
  if (!host) {
    host = document.createElement("div");
    host.id = "percyCharBlock";
    host.className = "pz-charblock";
    charAttrBlock.insertAdjacentElement("beforebegin", host);
  }
  if (!on) { host.hidden = true; host.innerHTML = ""; percyCharCtl = null; return; }
  charStrength.value = character ? (character.personality || "") : "";
  percyCharCtl = mountCharBlock(host, lastCharacterList, character);
}

let hgCharCtl = null;       // escolha do distrito (só campanhas Jogos Vorazes)
function setHungerForm(character){
  const on = isHunger(currentCampaign);
  let host = document.getElementById("hgCharBlock");
  if (!host) {
    host = document.createElement("div");
    host.id = "hgCharBlock";
    host.className = "pz-charblock hg-charblock";
    charAttrBlock.insertAdjacentElement("beforebegin", host);
  }
  if (!on) { host.hidden = true; host.innerHTML = ""; hgCharCtl = null; return; }
  const lab = (id) => document.querySelector(`label[for="${id}"]`);
  lab("charStrength").textContent = "talento na arena";
  charStrength.placeholder = "ex.: caçador silencioso, bom com arco, esconde-se bem";
  lab("charWeakness").textContent = "ponto fraco";
  hgCharCtl = mountDistrictBlock(host, () => lastCharacterList, character);
}

function openCharacterModal(character){
  editingCharacter = character || null;

  charName.value = character ? character.fullName || "" : "";
  charGender.value = character ? character.gender || "" : "";
  charStrength.value = character ? character.strength || "" : "";
  charWeakness.value = character ? character.weakness || "" : "";
  setPercyForm(character);
  setHungerForm(character);
  charPhoto.value = "";
  if (character && character.photoUrl) {
    charPhotoPreview.querySelector("img").src = character.photoUrl;
    charPhotoPreview.hidden = false;
  } else {
    charPhotoPreview.hidden = true;
  }
  characterError.textContent = "";
  setupAttrBlock(character);

  characterModalTitle.textContent = character ? "/bin/editar_ficha" : "/bin/nova_ficha";
  characterSubmitText.textContent = character ? "SALVAR ALTERAÇÕES" : "CRIAR FICHA";
  charPhotoHint.textContent = character ? "deixe em branco para manter a foto atual" : "";

  characterModal.classList.remove("hidden");
  setTimeout(() => charName.focus(), 50);
}
function closeCharacterModal(){
  characterModal.classList.add("hidden");
  editingCharacter = null;
}

createCharacterBtn.addEventListener("click", async () => {
  const handle = await ensureHandle();
  if (!handle) return;
  openCharacterModal(null);
});
characterModalClose.addEventListener("click", closeCharacterModal);

characterSubmit.addEventListener("click", async () => {
  if (!currentCampaign) return;

  const fullName = charName.value.trim();
  const gender = charGender.value.trim();
  let strength = charStrength.value.trim();
  let weakness = charWeakness.value.trim();
  const photoFile = charPhoto.files && charPhoto.files[0];

  if (fullName.length < 2) {
    characterError.textContent = "informe o nome completo do personagem.";
    return;
  }

  const isEditing = !!editingCharacter;

  // campanha Percy Jackson: personalidade no lugar de ponto forte/fraco + parente divino
  const percyOn = isPercy(currentCampaign) && percyCharCtl;
  let percyExtra = null;
  if (percyOn) {
    const personality = strength;
    if (personality.length < 3) { characterError.textContent = "descreva a personalidade do semideus."; return; }
    percyExtra = { personality };
    strength = isEditing ? (editingCharacter.strength || "") : "";
    weakness = isEditing ? (editingCharacter.weakness || "") : "";
    if (!(isEditing && editingCharacter.percy)) {
      const bad = percyCharCtl.validate();
      if (bad) { characterError.textContent = bad; return; }
      const sel = percyCharCtl.get();
      const taken = percyTakenGifts(lastCharacterList, isEditing ? editingCharacter.id : null);
      if (taken[`${sel.god}:${sel.gift}`]) { characterError.textContent = `esse presente divino já foi reservado por ${taken[`${sel.god}:${sel.gift}`]}.`; return; }
      percyExtra.percy = sel;
      if (!isEditing) Object.assign(percyExtra, { drachmas: 0, fx: [], cds: {} });
    }
  }

  // campanha Jogos Vorazes: distrito (máx. 3 tributos por distrito)
  let hgExtra = null;
  if (isHunger(currentCampaign) && hgCharCtl) {
    const bad = hgCharCtl.validate();
    if (bad) { characterError.textContent = bad; return; }
    hgExtra = { district: hgCharCtl.get() };
    if (!isEditing) Object.assign(hgExtra, { region: "", fx: [] });
  }
  const extraData = percyExtra || hgExtra;

  if (isEditing) {
    if (!campaignsAPI.updateCharacterInfo) {
      characterError.textContent = "backend ainda não carregou, tente novamente em instantes.";
      return;
    }
    characterSubmit.disabled = true;
    characterError.textContent = "salvando alterações...";
    try {
      await campaignsAPI.updateCharacterInfo(currentCampaign.id, editingCharacter.id, { fullName, gender, strength, weakness, photoFile, extra: extraData });
      logEvent("✎", `<b>${escapeHtml(getCurrentHandle())}</b> editou a ficha de <b>${escapeHtml(fullName)}</b>.`);
      characterSubmit.disabled = false;
      closeCharacterModal();
    } catch (err) {
      console.error("Falha ao editar personagem:", err);
      characterSubmit.disabled = false;
      characterError.textContent = describeError(err, "erro ao salvar alterações.");
    }
  } else {
    if (!campaignsAPI.createCharacter) {
      characterError.textContent = "backend ainda não carregou, tente novamente em instantes.";
      return;
    }
    let attrs = null;
    if (currentCampaign.diceSystem === "d20") {
      const v = validateAttrs(attrDraft);
      if (!v.ok) { characterError.textContent = v.error; return; }
      attrs = { ...attrDraft };
    }
    characterSubmit.disabled = true;
    characterError.textContent = "criando ficha...";
    try {
      await campaignsAPI.createCharacter(currentCampaign.id, { fullName, gender, strength, weakness, photoFile, attrs, extra: extraData });
      const gd = percyExtra && percyExtra.percy ? godOf({ percy: percyExtra.percy }) : null;
      logEvent("🆕", `<b>${escapeHtml(getCurrentHandle())}</b> criou a ficha de <b>${escapeHtml(fullName)}</b>${gd ? `, semideus filho(a) de <b>${escapeHtml(gd.n)}</b>` : ""}${hgExtra ? `, tributo do <b>Distrito ${hgExtra.district}</b> (${escapeHtml(DISTRICT_BY_N[hgExtra.district].sector)})` : ""}.`);
      characterSubmit.disabled = false;
      closeCharacterModal();
    } catch (err) {
      console.error("Falha ao criar personagem:", err);
      characterSubmit.disabled = false;
      characterError.textContent = describeError(err, "erro ao criar ficha.");
    }
  }
});

// ------------------------------------------------------------
// modal: adicionar item ao inventário
// ------------------------------------------------------------
let itemModalCharacter = null;

let itemFieldsCtl = null;
function syncItemFields(){
  if (!itemFieldsCtl) return;
  const pv = itemPreset.value || "";
  itemFieldsCtl.show(combatOn(currentCampaign) && !pv.startsWith("hg:") && !pv.startsWith("pj:") ? (pv || itemCategory.value) : "");
}
function openItemModal(character){
  itemModalCharacter = character;
  if (!itemFieldsCtl) {
    const host = document.createElement("div");
    host.id = "itemPercyFields";
    itemCategoryBlock.insertAdjacentElement("afterend", host);
    itemFieldsCtl = mountItemFields(host);
    itemCategory.addEventListener("change", syncItemFields);
    itemPreset.addEventListener("change", syncItemFields);
  }
  itemName.value = "";
  itemDescription.value = "";
  populateItemCategories();
  populateItemPresets();
  itemCategory.value = isPercy(currentCampaign) ? "arma" : "alimento";
  syncItemFields();
  itemQuantity.disabled = false;
  itemQuantity.value = "1";
  itemError.textContent = "";
  itemModal.classList.remove("hidden");
  setTimeout(() => itemName.focus(), 50);
}
function closeItemModal(){
  itemModal.classList.add("hidden");
  itemModalCharacter = null;
}
itemModalClose.addEventListener("click", closeItemModal);

itemSubmit.addEventListener("click", async () => {
  if (!currentCampaign || !itemModalCharacter) return;

  const name = itemName.value.trim();
  const description = itemDescription.value.trim();
  const presetVal = itemPreset.value || "";
  const hgPreset = presetVal.startsWith("hg:") ? presetVal.slice(3) : null;
  const pjPreset = presetVal.startsWith("pj:") ? presetVal.slice(3) : null;
  const category = hgPreset ? (HE.itemInfo(hgPreset).category) : (pjPreset ? percyItemInfo(pjPreset).category : (presetVal || itemCategory.value)); // erva = item pronto (categoria interna da erva)
  const quantity = parseInt(itemQuantity.value, 10);

  if (name.length < 1) {
    itemError.textContent = "informe o nome do item.";
    return;
  }
  if (!Number.isFinite(quantity) || quantity < 1) {
    itemError.textContent = "quantidade precisa ser um número maior que zero.";
    return;
  }
  if (!campaignsAPI.patchCharacter) {
    itemError.textContent = "backend ainda não carregou, tente novamente em instantes.";
    return;
  }
  if (pjPreset) {
    // item pronto do Percy Jackson: arma, armadura, escudo, cura ou objeto mágico já configurado
    const freshChar = lastCharacterList.find((c) => c.id === itemModalCharacter.id) || itemModalCharacter;
    const built = buildPercyItem(pjPreset, quantity);
    if (!built) { itemError.textContent = "item pronto não encontrado."; return; }
    const items = freshChar.items || [];
    if (built.unique && items.some((x) => x.key === built.key)) { itemError.textContent = "esta ficha já tem esse item (só pode ter um)."; return; }
    if (currentCampaign.diceSystem === "d20" && !built.noSlot) {
      const capNow = carryCapacity(freshChar), usedNow = itemsCarried(items);
      if (usedNow + quantity > capNow) {
        itemError.textContent = `capacidade excedida: a ficha carrega ${usedNow}/${capNow} itens (Força ${attrValue(freshChar, "forca")}) — cabem mais ${Math.max(0, capNow - usedNow)}.`;
        return;
      }
    }
    try {
      let list = addPercyItem(items, built);
      // armadura/escudo novo já sai equipado se o espaço do tipo estiver livre
      if (built.def) {
        const slot = built.category === "escudo" ? "escudo" : "armadura";
        const taken = EN.activeDefenseItems(items).some((i) => (i.category === "escudo" ? "escudo" : "armadura") === slot);
        if (!taken) list = EN.setDefenseEquipped(list, built.id, true);
      }
      itemSubmit.disabled = true; itemError.textContent = "adicionando item...";
      await campaignsAPI.patchCharacter(currentCampaign.id, itemModalCharacter.id, { items: list });
      logEvent("📦", `<b>${escapeHtml(getCurrentHandle())}</b> adicionou <b>${escapeHtml(built.name)}</b> (x${quantity}) à ficha de <b>${escapeHtml(itemModalCharacter.fullName)}</b>.`);
      itemSubmit.disabled = false;
      closeItemModal();
    } catch (err) {
      console.error("Falha ao adicionar item pronto do Percy Jackson:", err);
      itemSubmit.disabled = false;
      itemError.textContent = describeError(err, "erro ao adicionar item.");
    }
    return;
  }
  if (hgPreset) {
    // item pronto da Cornucópia: arma, escudo ou suprimento já configurado (munição, usos, função...)
    const freshChar = lastCharacterList.find((c) => c.id === itemModalCharacter.id) || itemModalCharacter;
    let built;
    try {
      built = HE.buildItem(hgPreset, quantity);
      const list = HE.addItemChecked(freshChar, built);
      itemSubmit.disabled = true; itemError.textContent = "adicionando item...";
      await campaignsAPI.patchCharacter(currentCampaign.id, itemModalCharacter.id, { items: list });
      logEvent("📦", `<b>${escapeHtml(getCurrentHandle())}</b> adicionou <b>${escapeHtml(built.name)}</b> (x${quantity}) à ficha de <b>${escapeHtml(itemModalCharacter.fullName)}</b>.`);
      itemSubmit.disabled = false;
      closeItemModal();
    } catch (err) {
      console.error("Falha ao adicionar item pronto:", err);
      itemSubmit.disabled = false;
      itemError.textContent = describeError(err, "erro ao adicionar item.");
    }
    return;
  }
  if (currentCampaign.diceSystem === "d20") {
    const freshChar = lastCharacterList.find((c) => c.id === itemModalCharacter.id) || itemModalCharacter;
    const capNow = carryCapacity(freshChar);
    const usedNow = itemsCarried(freshChar.items);
    if (usedNow + quantity > capNow) {
      itemError.textContent = `capacidade excedida: a ficha carrega ${usedNow}/${capNow} itens (Força ${attrValue(freshChar, "forca")}) — cabem mais ${Math.max(0, capNow - usedNow)}.`;
      return;
    }
  }

  let percyExtra = {};
  if (combatOn(currentCampaign)) {
    const r = itemFieldsCtl.read(category);
    if (r.error) { itemError.textContent = r.error; return; }
    percyExtra = r.extra || {};
  }
  const newItem = {
    id: `i_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    name, description, category, quantity, ...percyExtra
  };
  let newItems = [...(itemModalCharacter.items || []), newItem];
  if (newItem.def && newItem.def.equipped) newItems = EN.setDefenseEquipped(newItems, newItem.id, true);

  itemSubmit.disabled = true;
  itemError.textContent = "adicionando item...";

  try {
    await campaignsAPI.patchCharacter(currentCampaign.id, itemModalCharacter.id, { items: newItems });
    logEvent("📦", `<b>${escapeHtml(getCurrentHandle())}</b> adicionou <b>${escapeHtml(name)}</b> (x${quantity}) à ficha de <b>${escapeHtml(itemModalCharacter.fullName)}</b>.`);
    itemSubmit.disabled = false;
    closeItemModal();
  } catch (err) {
    console.error("Falha ao adicionar item:", err);
    itemSubmit.disabled = false;
    itemError.textContent = describeError(err, "erro ao adicionar item.");
  }
});

// ------------------------------------------------------------
// modal: transferir item para outra ficha
// ------------------------------------------------------------
let transferSource = null; // { character, item }

function openTransferModal(character, item){
  transferSource = { character, item };
  transferItemLabel.textContent = `${categoryIcon(item.category)} ${item.name} — você tem ${item.quantity}`;

  transferTarget.innerHTML = "";
  lastCharacterList
    .filter((c) => c.id !== character.id)
    .forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c.id;
      opt.textContent = c.fullName;
      transferTarget.appendChild(opt);
    });

  if (transferTarget.options.length === 0) {
    transferError.textContent = "não há outra ficha nessa campanha para receber o item.";
    transferSubmit.disabled = true;
  } else {
    transferError.textContent = "";
    transferSubmit.disabled = false;
  }

  transferQuantity.max = String(item.quantity);
  transferQuantity.value = String(item.quantity);

  transferModal.classList.remove("hidden");
}
function closeTransferModal(){
  transferModal.classList.add("hidden");
  transferSource = null;
}
transferModalClose.addEventListener("click", closeTransferModal);

transferSubmit.addEventListener("click", async () => {
  if (!currentCampaign || !transferSource) return;
  const { character, item } = transferSource;

  const targetId = transferTarget.value;
  const quantity = parseInt(transferQuantity.value, 10);

  if (!targetId) {
    transferError.textContent = "escolha uma ficha de destino.";
    return;
  }
  if (!Number.isFinite(quantity) || quantity < 1 || quantity > item.quantity) {
    transferError.textContent = `informe uma quantidade entre 1 e ${item.quantity}.`;
    return;
  }
  if (!campaignsAPI.transferItem) {
    transferError.textContent = "backend ainda não carregou, tente novamente em instantes.";
    return;
  }

  const targetCharacter = lastCharacterList.find((c) => c.id === targetId);
  const limitsOnTransfer = currentCampaign.diceSystem === "d20";
  if (limitsOnTransfer && targetCharacter) {
    const free = carryCapacity(targetCharacter) - itemsCarried(targetCharacter.items);
    if (quantity > free) {
      transferError.textContent = `a ficha de destino só tem espaço para mais ${Math.max(0, free)} item(ns) (limite pela Força).`;
      return;
    }
  }

  transferSubmit.disabled = true;
  transferError.textContent = "enviando item...";

  try {
    await campaignsAPI.transferItem(currentCampaign.id, character.id, targetId, item.id, quantity, limitsOnTransfer);
    logEvent("🔁", `<b>${escapeHtml(getCurrentHandle())}</b> enviou <b>${escapeHtml(item.name)}</b> (x${quantity}) de <b>${escapeHtml(character.fullName)}</b> para <b>${escapeHtml(targetCharacter ? targetCharacter.fullName : "?")}</b>.`);
    transferSubmit.disabled = false;
    closeTransferModal();
  } catch (err) {
    console.error("Falha ao transferir item:", err);
    transferSubmit.disabled = false;
    transferError.textContent = describeError(err, "erro ao transferir item.");
  }
});

// ------------------------------------------------------------
// grid de personagens
// ------------------------------------------------------------
let lastCharacterList = [];

const charFilters = { mine: false, injured: false, district: null };

// mesma conta de % que a ficha mostra
function damagePct(character){
  const max = maxDamageOf(character);
  return Math.floor((clampDamage(character.damage || 0, max) / max) * 100);
}

function resetCharacterFilters(){
  characterSearch.value = "";
  Object.assign(charFilters, { mine: false, injured: false, district: null });
}

function renderDistrictOptions(hunger){
  charDistrict.hidden = !hunger;
  if (!hunger) { charFilters.district = null; return; }
  const count = (n) => lastCharacterList.filter((c) => (Number(c.district) || 0) === n).length;
  const nums = [...Array.from({ length: 12 }, (_, i) => i + 1), 0];
  const html = `<option value="">todos os distritos</option>` + nums
    .map((n) => `<option value="${n}">${n ? `distrito ${n}` : "sem distrito"} (${count(n)})</option>`).join("");
  // só reescreve quando muda, para não fechar a lista aberta a cada atualização em tempo real
  if (charDistrict.dataset.html !== html) { charDistrict.innerHTML = html; charDistrict.dataset.html = html; }
  charDistrict.value = charFilters.district === null ? "" : String(charFilters.district);
}

function applyCharacterFilter(){
  const hunger = !!(currentCampaign && isHunger(currentCampaign));
  renderDistrictOptions(hunger);
  const term = characterSearch.value.trim();
  const byScene = currentCampaign && isPercy(currentCampaign)
    ? lastCharacterList.filter((c) => sceneFilterMatches(currentCampaign, c.id))
    : lastCharacterList;
  const filtered = filterAndSort(byScene, {
    term, ...charFilters, sort: charSort.value, isMine: isMineForNotify, pct: damagePct
  });

  const active = !!(term || charFilters.mine || charFilters.injured || charFilters.district !== null);
  charMine.setAttribute("aria-pressed", charFilters.mine);
  charInjured.setAttribute("aria-pressed", charFilters.injured);
  charClear.hidden = !active;
  charCount.textContent = active ? `${filtered.length} de ${byScene.length}` : "";

  characterEmpty.textContent = active && byScene.length
    ? "nenhuma ficha com esses filtros. toque em limpar para ver todas."
    : (byScene.length !== lastCharacterList.length ? "nenhuma ficha nesta cena." : "nenhum personagem criado nessa campanha ainda.");

  renderCharacters(filtered);
}

characterSearch.addEventListener("input", applyCharacterFilter);
charSort.addEventListener("change", applyCharacterFilter);
charMine.addEventListener("click", () => { charFilters.mine = !charFilters.mine; applyCharacterFilter(); });
charInjured.addEventListener("click", () => { charFilters.injured = !charFilters.injured; applyCharacterFilter(); });
charDistrict.addEventListener("change", () => {
  charFilters.district = charDistrict.value === "" ? null : Number(charDistrict.value);
  applyCharacterFilter();
});
charClear.addEventListener("click", () => { resetCharacterFilters(); applyCharacterFilter(); });

// no computador as abas da campanha também ficam presas no topo: a busca encosta logo abaixo delas
const campTabs = document.getElementById("cbTabs");
new ResizeObserver(() => {
  const h = getComputedStyle(campTabs).position === "sticky" ? campTabs.offsetHeight : 0;
  document.getElementById("charToolbar").style.setProperty("--tabs-h", `${h}px`);
}).observe(campTabs);

function renderCharacters(list){
  queueMicrotask(renderCombat);
  // preserva o texto sendo digitado no campo de ferimentos, se houver foco ativo
  let focusState = null;
  const active = document.activeElement;
  if (active && active.classList && active.classList.contains("injuries-textarea")) {
    focusState = {
      id: active.dataset.charId,
      value: active.value,
      selStart: active.selectionStart,
      selEnd: active.selectionEnd
    };
  }

  characterGrid.innerHTML = "";
  characterEmpty.hidden = list.length > 0;

  if (isHunger(currentCampaign)) {
    // fichas separadas por distrito (no máximo 3 tributos em cada)
    sortDistrictGroups(HE.groupByDistrict(list), { sort: charSort.value, isMine: isMineForNotify, pct: damagePct }).forEach(([n, arr]) => {
      const total = HE.districtCount(lastCharacterList, n);
      const sec = document.createElement("section");
      sec.className = "hg-district-group";
      sec.innerHTML = districtHeaderHtml(n, total);
      const grid = document.createElement("div");
      grid.className = "hg-district-grid";
      arr.forEach((character) => grid.appendChild(renderCharacterCard(character)));
      sec.appendChild(grid);
      characterGrid.appendChild(sec);
    });
  } else {
    list.forEach((character) => {
      characterGrid.appendChild(renderCharacterCard(character));
    });
  }

  if (focusState) {
    const el = characterGrid.querySelector(`.injuries-textarea[data-char-id="${CSS.escape(focusState.id)}"]`);
    if (el) {
      el.value = focusState.value;
      el.focus();
      el.setSelectionRange(focusState.selStart, focusState.selEnd);
    }
  }
}

// ---------- helpers visuais da ficha ----------
function sectionTitle(iconName, text, extra){
  return `<div class="section-title">${icon(iconName)}<span>${text}</span>${extra || ""}</div>`;
}

function attrPips(value){
  return `<span class="attr-pips" aria-hidden="true">${Array.from({ length: ATTR_MAX }, (_, i) => `<i class="${i < value ? "on" : ""}"></i>`).join("")}</span>`;
}

// marcas nas faixas de status (25/50/75%) da barra de dano
function damageTicks(extra){
  return `<i class="tick" style="left:25%"></i><i class="tick" style="left:50%"></i><i class="tick" style="left:75%"></i>${extra || ""}`;
}

// ids de personagens com os controles do narrador abertos — persiste entre re-renders
const ctrlTabs = new Map();          // aba aberta nos controles do narrador de cada ficha

// ids de personagens com a ficha expandida — persiste entre re-renders
// (toda mudança de dado/kit/ferimento re-renderiza a lista inteira)
const expandedCharacterIds = new Set();
const sheetTabs = new Map();            // aba aberta na ficha de cada personagem (resumo | inventario | perfil)

function renderCharacterCard(character){
  const handle = getCurrentHandle();
  const uid = getCurrentUid();

  const isCampaignCreator = currentCampaign ? isCurrentUserCampaignCreator(currentCampaign) : false;
  const isCharCreator = !!(
    (uid && character.creatorUid && uid === character.creatorUid) ||
    (!character.creatorUid && handle && character.creator && handle.toLowerCase() === character.creator.toLowerCase())
  );

  const canEditDamage = isCampaignCreator;
  const canEditInjuries = isCampaignCreator || isCharCreator;
  const canManageItems = isCampaignCreator; // só o narrador adiciona/ajusta quantidade/exclui itens
  const canTransferItems = isCampaignCreator || isCharCreator; // narrador ou dono da ficha podem enviar/usar itens
  const canEditHungerThirst = isCampaignCreator; // só o narrador ajusta fome/sede manualmente
  const hungerThirstOn = !!(currentCampaign && currentCampaign.hungerThirstEnabled);
  const percyOn = isPercy(currentCampaign);
  const hgOn = isHunger(currentCampaign);
  const combatMode = percyOn || hgOn;
  const hgEx = hgOn ? maxExtra(character) : 0;

  const maxDmg = maxDamageOf(character);
  const damage = clampDamage(character.damage || 0, maxDmg);
  const dead = damage >= maxDmg;
  const status = damageStatus(dead ? 100 : Math.floor((damage / maxDmg) * 100));
  const fillPct = Math.min(100, Math.round((damage / maxDmg) * 100));
  const sanityOn = !!(currentCampaign && currentCampaign.sanityEnabled);
  const bleedingOn = !!(currentCampaign && currentCampaign.bleedingEnabled);
  const herbsOn = !!(currentCampaign && currentCampaign.herbsEnabled);
  const sanity = Math.max(0, Math.min(100, Math.round(character.sanity || 0)));
  const insane = sanityOn && sanity >= 100;
  const bodySt = bodyState(damage, character);
  const bleedNow = bleedingOn && character.bleeding ? character.bleeding : null;
  const bleedProg = bleedNow ? bleedProgress(bleedNow, Date.now()) : null;
  const hasAttrs = !!(character.attrs && typeof character.attrs === "object");
  const d20On = !!(currentCampaign && currentCampaign.diceSystem === "d20");
  const canRollAttrs = isCampaignCreator || isCharCreator; // só o dono da ficha (ou o narrador) rola
  // dado puro: d20 nas campanhas D20, d6 (com a variação escolhida) nas D6 — botão fica junto dos atributos
  const pureRollHtml = canRollAttrs ? `
          <div class="pure-roll-row">
            ${d20On ? "" : `<div class="mode-select pure-modes" title="${escapeHtml(DICE_TABLES[diceUI.mode].intro)}">${Object.entries(DICE_TABLES).map(([k, t]) => `<button type="button" class="mode-btn ${k === diceUI.mode ? "active" : ""}" data-dice-mode="${k}">${t.label}</button>`).join("")}</div>`}
            <button type="button" class="btn-mini pure-roll-btn" data-action="pure-roll">${icon("dice")} rolar ${d20On ? "d20 puro" : "d6"}</button>
          </div>` : "";
  const menuAttr = (attrMenu && attrMenu.charId === character.id && canRollAttrs && d20On) ? attrMenu.attr : null;
  const menuInfo = menuAttr ? ATTRS.find((a) => a.key === menuAttr) : null;
  const limitsOn = d20On; // limite de carga só existe em campanhas D20
  const cap = carryCapacity(character);
  const carried = itemsCarried(character.items);
  const disadv = disadvantageFor(character); // Mancando / No Chão: todos os testes com desvantagem
  const hunger = character.hunger ?? 3;
  const thirst = character.thirst ?? 3;
  const isExpanded = expandedCharacterIds.has(character.id);
  // abas da ficha: Resumo · (Poderes | Arena) · Inventário · Perfil · (Narrador)
  const sheetTabList = [["resumo", "Resumo"]];
  if (percyOn) sheetTabList.push(["sistema", "Poderes"]);
  else if (hgOn) sheetTabList.push(["sistema", "Arena"]);
  sheetTabList.push(
    ["inventario", `Inventário${(character.items || []).length ? ` <small class="sheet-tab-count">${(character.items || []).length}</small>` : ""}`],
    ["perfil", "Perfil"]
  );
  if (percyOn && impostorTab(character)) sheetTabList.push(["impostor", "Impostor"]);
  if (canEditDamage) sheetTabList.push(["narrador", "Narrador"]);
  const fxSum = percyOn ? percyFxSummary(character) : { n: 0, bad: 0 };
  const sheetTab = sheetTabList.some(([id]) => id === sheetTabs.get(character.id)) ? sheetTabs.get(character.id) : "resumo";
  const sheetPaneAttr = (id) => `data-sheet-pane="${id}" ${id === sheetTab ? "" : "hidden"}`;

  const card = document.createElement("div");
  card.className = "character-card" + (dead ? " is-dead" : "") + (insane && !dead ? " is-insane" : "") + (percyOn ? " percy" : "") + (percyOn && percyDecoys(character) ? " has-decoy" : "") + (hgOn ? " hg" : "");
  if (percyOn && character.impostor) card.classList.add("is-impostor");
  const sceneFx = percyOn ? sceneVisual(currentCampaign, character.id) : "";
  if (sceneFx) card.classList.add(...sceneFx.split(" "));
  if (hgOn && character.district && DISTRICT_BY_N[character.district]) {
    card.style.setProperty("--dist", DISTRICT_BY_N[character.district].color);
    card.style.setProperty("--seal-img", iconDataUri(DISTRICT_BY_N[character.district].ico));
    card.classList.add("has-dist");
  }
  card.dataset.charId = character.id;
  card.classList.toggle("is-mine", isCharCreator);
  if (hgOn) card.dataset.bodystate = dead ? "morto" : bodySt.key;
  const pGod = percyOn ? godOf(character) : null;
  if (pGod) card.style.setProperty("--god", pGod.color);

  const vigor = attrValue(character, "vigor");
  const attrVals = ATTRS.map((a) => attrValue(character, a.key));
  const attrTop = Math.max(...attrVals);
  const attrAllEqual = attrVals.every((v) => v === attrVals[0]);
  const hasPhoto = !!character.photoUrl;
  const nameSuffix = dead ? ` ${icon("skull")}` : (insane ? ` ${icon("spiral")}` : "");
  const mancP = Math.min(100, ((50 + 5 * vigor + hgEx) / maxDmg) * 100);
  const chaoP = Math.min(100, ((80 + 5 * vigor + hgEx) / maxDmg) * 100);
  const stateTicks = bleedingOn
    ? `<i class="tick state state-mancando" style="left:${mancP}%" title="Mancando a partir de ${50 + 5 * vigor + hgEx + 1}% de dano"></i><i class="tick state state-chao" style="left:${chaoP}%" title="No Chão a partir de ${80 + 5 * vigor + hgEx + 1}% de dano"></i>`
    : "";

  card.classList.toggle("is-open", isExpanded);
  card.classList.toggle("has-photo", hasPhoto);

  card.innerHTML = `
    <div class="character-card-head">
      <div class="character-thumb-wrap">
      ${hasPhoto
        ? `<img class="character-thumb" src="${character.photoUrl}" alt="${escapeHtml(character.fullName)}">`
        : `<div class="character-thumb character-thumb-placeholder">${icon("user", 24)}</div>`
      }${hgOn ? hungerSeal(character) : ""}
      </div>
      <div class="character-head-info">
        <div class="character-name-row">
          <span class="character-name">${escapeHtml(character.fullName)}${nameSuffix}</span>
          ${isCharCreator ? `<button class="btn-mini" data-action="edit-char">✎</button>` : ""}
          ${(isCampaignCreator || isCharCreator) ? `<button class="btn-mini btn-mini-danger" data-action="delete-char" title="Excluir ficha" aria-label="Excluir ficha">🗑</button>` : ""}
        </div>
        <div class="character-head-meta">
          <span class="damage-status-pill ${status.cls}">${status.label} · ${damage}%${maxDmg !== 100 ? ` / ${maxDmg}%` : ""}</span>
          ${bleedNow ? `<span class="state-pill state-bleeding">${icon("droplet")} <span class="pill-text">sangrando</span></span>` : ""}
          ${insane && !dead ? `<span class="state-pill state-insane">${icon("spiral")} <span class="pill-text">insano</span></span>` : ""}
          ${bleedingOn && !dead ? `<span class="state-pill secondary state-${bodySt.key}" title="${bodySt.label}">${stateIcon(bodySt.key)} <span class="pill-text">${bodySt.label}</span></span>` : ""}
          ${(percyOn && !dead && fxSum.n) ? `<span class="state-pill secondary state-fx ${fxSum.bad ? "bad" : ""}" title="efeitos ativos">${icon("activity")} <span class="pill-text">${fxSum.n} ${fxSum.n === 1 ? "efeito" : "efeitos"}</span></span>` : ""}
          ${disadv && !dead ? `<span class="state-pill secondary state-disadv" title="testes com desvantagem até se curar">${icon("alert")} <span class="pill-text">desvantagem</span></span>` : ""}
          ${percyOn && !dead ? sceneBadge(currentCampaign, character.id, isCampaignCreator) : ""}
          ${isCharCreator ? `<span class="mine-pill">sua</span>` : ""}
          <span class="character-gender">${escapeHtml(character.gender || "não informado")}</span>
        </div>
        ${hgOn ? hungerQuickRow({ character, damage, status, sanity, sanityOn, insane, hunger, thirst, bleedNow, disadv, dead }) : ""}
        <div class="damage-bar mini">
          <div class="damage-bar-fill" style="width:${fillPct}%; background:${status.color};"></div>
          ${damageTicks()}
        </div>
      </div>
      ${percyOn ? percyPurseBadge(character) : ""}
      <button class="expand-toggle ${isExpanded ? "open" : ""}" aria-label="Expandir ficha">▾</button>
    </div>

    ${waitHtml(character)}
    <div class="character-card-details" ${isExpanded ? "" : "hidden"}>
      ${percyOn ? percyPurse(character) : ""}
      <div class="ctl-tabs sheet-tabs" role="tablist" aria-label="Seções da ficha">
        ${sheetTabList.map(([id, label]) => `<button type="button" class="ctl-tab ${id === sheetTab ? "on" : ""}" role="tab" aria-selected="${id === sheetTab}" data-sheet-tab="${id}">${label}</button>`).join("")}
      </div>

      <div class="sheet-pane" role="tabpanel" ${sheetPaneAttr("resumo")}>
      ${hasPhoto ? `
        <div class="character-portrait">
          <img src="${character.photoUrl}" alt="${escapeHtml(character.fullName)}">
          ${percyOn ? percyGhosts(character) : ""}
          <div class="portrait-overlay">
            <span class="portrait-name">${escapeHtml(character.fullName)}${nameSuffix}</span>
            <span class="character-gender">${escapeHtml(character.gender || "não informado")}</span>
          </div>
        </div>
      ` : ""}

      ${hgOn ? hungerBanner(character) : ""}
      ${hgOn ? hungerStatusPanel({
        character, damage, maxDmg, status, fillPct, ticksHtml: damageTicks(stateTicks), bodySt, disadv, sanityOn, sanity, insane,
        hunger, thirst, canEditHT: canEditHungerThirst, bleedNow, bleedProg, canEditDamage, fmtCountdown, bleedTicks: BLEED_TICKS,
        stateIconHtml: stateIcon(bodySt.key), vigor, dead, htOn: hungerThirstOn, bleedingOn,
      }) : `
      <section class="sheet-section vital">
        ${sectionTitle("vigor", "vital")}
        <div class="vital-row">
          <span class="vital-num ${status.cls}">${damage}<small>%</small></span>
          <span class="vital-meta">
            <span class="damage-status-pill ${status.cls}">${status.label}</span>
            ${maxDmg !== 100 ? `<span class="vital-limit">limite ${maxDmg}% (Vigor ${vigor})</span>` : `<span class="vital-limit">dano acumulado</span>`}
          </span>
        </div>
        <div class="damage-bar big">
          <div class="damage-bar-fill" style="width:${fillPct}%; background:${status.color};"></div>
          ${damageTicks(stateTicks)}
        </div>
      </section>
      `}

      ${percyOn ? omensHtml(character) : ""}
      ${percyOn ? percyEffects(character) : ""}

      ${hasAttrs ? `
        <section class="sheet-section">
          ${sectionTitle("dice", "atributos", (canRollAttrs && d20On) ? `<em class="section-hint">toque para rolar</em>` : "")}
          <div class="attr-chips">${ATTRS.map((a, i) => {
            const v = attrVals[i];
            const top = !attrAllEqual && attrTop > 0 && v === attrTop ? " peak" : "";
            const inner = `<span class="attr-ico">${icon(a.key)}</span><span class="attr-label"><span class="full">${a.label}</span><span class="abbr" aria-hidden="true">${a.label.slice(0, 3)}</span></span><b class="attr-num">${v}</b>${combatMode ? attrBadge(character, a.key) : ""}${hgOn ? attrPassiveBadge(character, a.key) : ""}${attrPips(v)}`;
            return (canRollAttrs && d20On)
              ? `<button type="button" class="attr-chip clickable${top} ${menuAttr === a.key ? "active" : ""}" data-action="attr-roll" data-attr="${a.key}" aria-label="${a.label} ${v}" title="${escapeHtml(a.desc)} — clique para rolar">${inner}<span class="attr-hint">rolar</span></button>`
              : `<span class="attr-chip${top}" aria-label="${a.label} ${v}" title="${escapeHtml(a.desc)}">${inner}</span>`;
          }).join("")}</div>
          ${d20On ? pureRollHtml : ""}
          ${menuInfo ? `<div class="attr-roll-menu"><span>${icon("dice")} rolar <b>${menuInfo.label}</b> (+${insane ? 0 : attrValue(character, menuInfo.key)}${insane ? " · INSANO" : ""}):</span>${Object.entries(D20_TESTS).map(([k, t]) => `<button type="button" class="btn-mini" data-action="attr-test" data-test="${k}">${t.label} (${t.min}+)</button>`).join("")}<button type="button" class="btn-mini" data-action="attr-cancel">cancelar</button>${insane ? `<span class="attr-roll-warn">${icon("alert")} Insano: todos os bônus de atributo nos testes são <b>+0</b>.</span>` : ""}${disadv ? `<span class="attr-roll-warn">${icon("alert")} ${disadv}: este teste será rolado com <b>desvantagem</b> (2d20, vale o menor). Cure-se para voltar ao estado Normal.</span>` : ""}</div>` : ""}
          <div class="attr-roll-result" data-char-id="${character.id}">${attrRollResults.get(character.id) || ""}</div>
        </section>
      ` : ""}

      ${(!hasAttrs && canRollAttrs) ? `
        <section class="sheet-section">
          ${sectionTitle("dice", "dado")}
          ${pureRollHtml}
          <div class="attr-roll-result" data-char-id="${character.id}">${attrRollResults.get(character.id) || ""}</div>
        </section>
      ` : ""}

      ${(!hgOn && (bleedingOn || sanityOn)) ? `
        <section class="sheet-section">
          ${sectionTitle("activity", "estado")}
          ${bleedingOn ? `
            <div class="body-state state-${bodySt.key}">
              <span class="body-state-name">${stateIcon(bodySt.key)} <b>${bodySt.label}</b></span>
              <span class="body-state-desc">${escapeHtml(bodySt.desc)}</span>
              ${disadv ? `<span class="body-state-warn">${icon("alert")} Todos os testes desta ficha são rolados com <b>desvantagem</b> (2d20, vale o menor) até ela se curar e voltar ao estado Normal.</span>` : ""}
            </div>
            ${bleedNow ? `
              <div class="bleed-row">
                <span>${icon("droplet")} <b>sangrando</b> — termina em <span class="bleed-countdown" data-bleed-start="${bleedNow.startedAt}">${fmtCountdown(bleedProg.msLeft)}</span> · ${bleedProg.appliedTicks}/${BLEED_TICKS} (+5% a cada 10 min)</span>
                ${canEditDamage ? `<button class="btn-mini" data-action="bleed-stop">parar</button>` : ""}
              </div>
            ` : ""}
          ` : ""}
          ${sanityOn ? `
            <div class="sanity-block ${insane ? "insane" : ""}">
              <div class="damage-head"><span>${icon("spiral")} sanidade (100% = insano)</span><span class="sanity-val">${insane ? "INSANO" : `${sanity}%`}</span></div>
              <div class="damage-bar"><div class="damage-bar-fill sanity-fill" style="width:${sanity}%;"></div></div>
              ${insane ? `<p class="insane-desc">${escapeHtml(INSANE_DESC)}</p><p class="insane-desc">🌀 Atributos +0 nos testes; 50% de chance de se atacar ao atacar e 50% de perder o item usado.</p>` : ""}
            </div>
          ` : ""}
        </section>
      ` : ""}

      ${hungerThirstOn && !percyOn && !hgOn ? `
        <section class="sheet-section">
          ${sectionTitle("utensils", "necessidades")}
          <div class="ht-block">
            <div class="ht-stat-row ${hunger === 0 ? "critical" : ""}">
              <span class="ht-stat-label ht-hunger">${icon("utensils")} fome</span>
              <div class="ht-pips">
                ${[1, 2, 3].map((n) => `<span class="ht-pip hunger ${n <= hunger ? "filled" : ""}"></span>`).join("")}
              </div>
              ${canEditHungerThirst ? `
                <div class="ht-stat-controls">
                  <button class="btn-mini" data-action="ht-dec" data-stat="hunger">-</button>
                  <button class="btn-mini" data-action="ht-inc" data-stat="hunger">+</button>
                </div>
              ` : ""}
            </div>
            <div class="ht-stat-row ${thirst === 0 ? "critical" : ""}">
              <span class="ht-stat-label ht-thirst">${icon("droplet")} sede</span>
              <div class="ht-pips">
                ${[1, 2, 3].map((n) => `<span class="ht-pip thirst ${n <= thirst ? "filled" : ""}"></span>`).join("")}
              </div>
              ${canEditHungerThirst ? `
                <div class="ht-stat-controls">
                  <button class="btn-mini" data-action="ht-dec" data-stat="thirst">-</button>
                  <button class="btn-mini" data-action="ht-inc" data-stat="thirst">+</button>
                </div>
              ` : ""}
            </div>
          </div>
        </section>
      ` : ""}

      ${percyOn ? percyDrachmas(character) : ""}
      </div>

      ${combatMode ? `<div class="sheet-pane" role="tabpanel" ${sheetPaneAttr("sistema")}>
      ${percyOn ? percySections(character) : ""}
      ${hgOn ? hungerSections(character) : ""}
      </div>` : ""}

      ${percyOn && impostorTab(character) ? `<div class="sheet-pane" role="tabpanel" ${sheetPaneAttr("impostor")}>${impostorPane(character)}</div>` : ""}
      <div class="sheet-pane" role="tabpanel" ${sheetPaneAttr("perfil")}>
      <section class="sheet-section">
        ${sectionTitle("user", "perfil")}
        ${percyOn ? percyPersonality(character) : `<div class="character-traits">
          <div class="trait-chip trait-strength">
            <span class="trait-chip-label">${icon("shield")} ${hgOn ? "talento na arena" : "ponto forte"}</span>
            <span class="trait-chip-value">${escapeHtml(character.strength || "—")}</span>
          </div>
          <div class="trait-chip trait-weakness">
            <span class="trait-chip-label">${icon("skull")} ponto fraco</span>
            <span class="trait-chip-value">${escapeHtml(character.weakness || "—")}</span>
          </div>
        </div>`}
        ${percyOn ? bondsHtml(character) : ""}
        <div class="injuries-box">
          <span class="injuries-label">ferimentos e limitações</span>
          <textarea class="injuries-textarea" data-char-id="${character.id}" ${canEditInjuries ? "" : "disabled"} placeholder="${canEditInjuries ? "descreva ferimentos, sequelas, limitações..." : "somente o narrador ou quem criou a ficha pode editar."}">${escapeHtml(character.injuries || "")}</textarea>
          ${canEditInjuries ? `<button class="btn-mini injuries-save" data-action="save-injuries">salvar ferimentos</button>` : ""}
        </div>
      </section>
      </div>

      <div class="sheet-pane" role="tabpanel" ${sheetPaneAttr("inventario")}>
      <section class="sheet-section inventory-box">
        <div class="inventory-head">
          <span class="section-title">${icon("backpack")}<span>inventário</span>${limitsOn ? ` <span class="cap-count ${carried >= cap ? "full" : ""}" title="limite: 5 itens + 2 por ponto de Força">${carried}/${cap}</span>` : ""}</span>
          <span class="inventory-head-actions">
            ${(herbsOn && canTransferItems) ? `<button class="btn-mini" data-action="mix-herbs">🧪 misturar ervas</button>` : ""}
            ${canManageItems ? `<button class="btn-mini" data-action="add-item">+ item</button>` : ""}
          </span>
        </div>
        ${limitsOn ? `<div class="cap-bar ${carried >= cap ? "full" : (carried >= cap * 0.75 ? "high" : "")}" title="${carried} de ${cap} espaços usados"><i style="width:${Math.min(100, Math.round(cap ? (carried / cap) * 100 : 0))}%"></i></div>` : ""}
        <div class="inventory-list">
          ${(character.items || []).map((item) => {
            const tags = `${combatMode ? itemMeta(item, character) : ""}${hgOn ? hungerItemMeta(item) : ""}`;
            const catCls = HERBS[item.category] ? "erva" : item.category;
            const desc = item.description || "";
            const main = `${combatMode ? itemActions(item, character) : ""}${hgOn ? hungerItemActions(item, character) : ""}
                ${(herbsOn && canTransferItems && HERBS[item.category])
                  ? `<button class="btn-mini" data-action="item-herb" data-item-id="${item.id}" ${(item.quantity > 0 && herbUsable(item.category, damage, bleedNow, sanity, !!character.infection)) ? "" : "disabled"}>usar</button>`
                  : ""}
                ${(canTransferItems && item.category === "cura" && (!item.key || !hgOn))
                  ? `<button class="btn-mini" data-action="item-cure" data-item-id="${item.id}" ${(item.quantity > 0 && (damage > 0 || bleedNow)) ? "" : "disabled"}>usar (cura)</button>`
                  : ""}
                ${(hungerThirstOn && canTransferItems && !item.key && (item.category === "alimento" || item.category === "bebida"))
                  ? `<button class="btn-mini" data-action="item-consume" data-item-id="${item.id}">consumir</button>`
                  : ""}
                ${(percyOn && item.upgrade && canTransferItems) ? `<button class="btn-mini pz-use" data-pitem-upgrade="${item.id}">Consumir e subir de nível</button>` : ""}`;
            const manage = `${canManageItems ? `<button class="btn-mini" data-action="item-dec" data-item-id="${item.id}" title="tirar 1">−</button>` : ""}
                ${canManageItems ? `<button class="btn-mini" data-action="item-inc" data-item-id="${item.id}" title="adicionar 1">+</button>` : ""}
                ${canTransferItems ? `<button class="btn-mini" data-action="item-transfer" data-item-id="${item.id}" title="enviar para outra ficha">↗</button>` : ""}
                ${canManageItems ? `<button class="btn-mini" data-action="item-delete" data-item-id="${item.id}" title="excluir">🗑️</button>` : ""}`;
            return `
            <article class="item-row cat-${catCls}${item.upgrade ? " is-special" : ""}"${item.upgrade ? ` style="--c:${lookOf(item.upgrade)[0]}"` : ""} data-item-id="${item.id}">
              <header class="item-head">
                <span class="item-icon">${item.upgrade ? specialIcon(item.upgrade) : categoryIcon(item.category)}</span>
                <span class="item-name">${escapeHtml(item.name)}${item.upgrade ? `<small>Especial: ${escapeHtml(upgradeText(item.upgrade))}</small>` : ""}</span>
                <span class="item-qty" title="quantidade">×${item.quantity}</span>
              </header>
              ${tags ? `<div class="item-tags">${tags}</div>` : ""}
              ${desc ? `<p class="item-desc ${desc.length > 90 ? "long" : ""}" ${desc.length > 90 ? 'title="toque para ler tudo" data-action="toggle-desc"' : ""}>${escapeHtml(desc)}</p>` : ""}
              ${(main.trim() || manage.trim()) ? `<footer class="item-actions">
                <span class="item-main">${main}</span>
                <span class="item-manage">${manage}</span>
              </footer>` : ""}
            </article>`;
          }).join("")}
        </div>
        ${(character.items || []).length === 0 ? `<p class="inventory-empty"><span>🎒</span>mochila vazia${canManageItems ? " — use <b>+ item</b> para equipar este personagem." : "."}</p>` : ""}
        ${hgOn && canTransferItems ? hungerCraftActions(character) : ""}
      </section>
      </div>

      ${canEditDamage ? `
        <div class="sheet-pane" role="tabpanel" ${sheetPaneAttr("narrador")}>
        <div class="narr-live" aria-label="estado atual da ficha">
          <span class="damage-status-pill ${status.cls}">${status.label} · ${damage}%${maxDmg !== 100 ? ` / ${maxDmg}%` : ""}</span>
          ${sanityOn ? `<span class="narr-live-san">${icon("spiral")} ${insane ? "insano" : `${sanity}%`}</span>` : ""}
          ${bleedNow ? `<span class="narr-live-san">${icon("droplet")} sangrando</span>` : ""}
          <div class="damage-bar mini"><div class="damage-bar-fill" style="width:${fillPct}%; background:${status.color};"></div></div>
        </div>
        <section class="sheet-section controls open">
          <div class="controls-body">
            ${(() => {
              const panes = [];
              panes.push(["vida", "❤️ Vida", `
                <div class="ctl-row"><span class="ctl-lbl">dano</span>
                  <span class="damage-quick">
                    <button class="btn-mini" data-action="dmg" data-delta="-10">-10%</button>
                    <button class="btn-mini" data-action="dmg" data-delta="-5">-5%</button>
                    <button class="btn-mini" data-action="dmg" data-delta="5">+5%</button>
                    <button class="btn-mini" data-action="dmg" data-delta="10">+10%</button>
                  </span></div>
                <div class="ctl-row"><span class="ctl-lbl">exato</span>
                  <input type="number" class="damage-input" min="0" max="${maxDmg}" placeholder="0-${maxDmg}" data-action="dmg-input">
                  <button class="btn-mini damage-apply-btn" data-action="dmg-apply">aplicar</button></div>`]);
              if (sanityOn) panes.push(["san", "🌀 Sanidade", `
                <div class="ctl-row"><span class="ctl-lbl">sanidade</span>
                  <span class="damage-quick sanity-quick">
                    <button class="btn-mini" data-action="san" data-delta="-10">-10%</button>
                    <button class="btn-mini" data-action="san" data-delta="-5">-5%</button>
                    <button class="btn-mini" data-action="san" data-delta="5">+5%</button>
                    <button class="btn-mini" data-action="san" data-delta="10">+10%</button>
                  </span></div>`]);
              const estado = `${(bleedingOn && !dead && !bleedNow) ? `<div class="ctl-row"><span class="ctl-lbl">sangramento</span><button class="btn-mini" data-action="bleed-start">${icon("droplet")} iniciar</button></div>` : ""}${hgOn ? hungerControls(character) : ""}`;
              if (estado.trim()) panes.push(["estado", hgOn ? "🏹 Estado" : "🩸 Estado", estado]);
              if (percyOn) panes.push(["percy", "✨ Poderes", percyControls(character)]);
              const cur = panes.some((p) => p[0] === ctrlTabs.get(character.id)) ? ctrlTabs.get(character.id) : panes[0][0];
              return `${panes.length > 1 ? `<div class="ctl-tabs" role="tablist">${panes.map(([id, label]) => `<button type="button" class="ctl-tab ${id === cur ? "on" : ""}" role="tab" data-ctl-tab="${id}">${label}</button>`).join("")}</div>` : ""}
              ${panes.map(([id, , html]) => `<div class="ctl-pane" data-ctl-pane="${id}" ${id === cur ? "" : "hidden"}>${html}</div>`).join("")}`;
            })()}
          </div>
        </section>
        </div>
      ` : ""}

      <p class="card-error" data-card-error hidden></p>
    </div>
  `;

  // ---- eventos ----
  function showCardError(err, fallback){
    const el = card.querySelector("[data-card-error]");
    if (!el) return;
    el.textContent = describeError(err, fallback);
    el.hidden = false;
    clearTimeout(el._hideTimer);
    el._hideTimer = setTimeout(() => { el.hidden = true; }, 6000);
  }

  decorateCombat(card, character);
  const headEl = card.querySelector(".character-card-head");
  const scenePill = card.querySelector("[data-scene-pill]");
  if (scenePill) scenePill.addEventListener("click", (ev) => { ev.stopPropagation(); openSceneMenu(scenePill, character.id); });
  headEl.addEventListener("click", (ev) => {
    // o botão "✎ editar" também fica dentro do cabeçalho clicável — não deixa o clique nele expandir/recolher
    if (ev.target.closest('[data-action="edit-char"], [data-action="delete-char"]')) return;
    const details = card.querySelector(".character-card-details");
    const toggleBtn = card.querySelector(".expand-toggle");
    const nowOpen = details.hidden;
    details.hidden = !nowOpen;
    toggleBtn.classList.toggle("open", nowOpen);
    card.classList.toggle("is-open", nowOpen);
    if (nowOpen) expandedCharacterIds.add(character.id);
    else expandedCharacterIds.delete(character.id);
  });

  card.querySelectorAll('[data-action="toggle-desc"]').forEach((d) => d.addEventListener("click", () => d.classList.toggle("open")));
  // barra de abas: rola de lado quando não cabe, esmaece a borda com mais abas e centraliza a aba ativa
  const sheetBar = card.querySelector(".sheet-tabs");
  const updateSheetBar = () => {
    if (!sheetBar) return;
    const max = sheetBar.scrollWidth - sheetBar.clientWidth;
    sheetBar.classList.toggle("can-left", max > 4 && sheetBar.scrollLeft > 4);
    sheetBar.classList.toggle("can-right", max > 4 && sheetBar.scrollLeft < max - 4);
  };
  const centerSheetTab = (smooth) => {
    const on = sheetBar && sheetBar.querySelector(".ctl-tab.on");
    if (!on) return;
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    sheetBar.scrollTo({ left: on.offsetLeft - (sheetBar.clientWidth - on.offsetWidth) / 2, behavior: smooth && !reduce ? "smooth" : "auto" });
  };
  if (sheetBar) {
    sheetBar.addEventListener("scroll", updateSheetBar, { passive: true });
    // só mede quando a ficha está aberta e visível (antes disso as larguras são 0)
    let firstFit = true;
    if (typeof ResizeObserver === "function") {
      new ResizeObserver(() => {
        if (!sheetBar.clientWidth) return;
        if (firstFit) { firstFit = false; centerSheetTab(false); }
        updateSheetBar();
      }).observe(sheetBar);
    }
  }
  card.querySelectorAll("[data-sheet-tab]").forEach((b) => b.addEventListener("click", () => {
    const t = b.dataset.sheetTab;
    sheetTabs.set(character.id, t);
    card.querySelectorAll("[data-sheet-tab]").forEach((x) => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-selected", String(on)); });
    card.querySelectorAll("[data-sheet-pane]").forEach((p) => { p.hidden = p.dataset.sheetPane !== t; });
    centerSheetTab(true);
  }));
  card.querySelectorAll("[data-ctl-tab]").forEach((b) => b.addEventListener("click", () => {
    const t = b.dataset.ctlTab;
    ctrlTabs.set(character.id, t);
    card.querySelectorAll("[data-ctl-tab]").forEach((x) => x.classList.toggle("on", x === b));
    card.querySelectorAll("[data-ctl-pane]").forEach((p) => { p.hidden = p.dataset.ctlPane !== t; });
  }));
  if (isCharCreator) {
    const editBtn = card.querySelector('[data-action="edit-char"]');
    if (editBtn) {
      editBtn.addEventListener("click", () => openCharacterModal(character));
    }
  }

  // excluir a ficha: o dono dela ou o narrador (de qualquer ficha da campanha)
  const delCharBtn = card.querySelector('[data-action="delete-char"]');
  if (delCharBtn) {
    delCharBtn.addEventListener("click", () => {
      const campaignId = currentCampaign.id;
      const others = !isCharCreator;
      confirmDialog({
        title: "/bin/excluir_ficha",
        message: `Excluir a ficha de <b>${escapeHtml(character.fullName)}</b>?`,
        detail: `⚠ O personagem${others ? ` de <b>${escapeHtml(character.creator || "outro jogador")}</b>` : ""}, o inventário e tudo o que estiver nele serão apagados <b>para todos</b>. <b>Não é possível desfazer.</b>`,
        okText: "excluir ficha",
        run: async () => {
          await campaignsAPI.deleteCharacter(campaignId, character.id);
          expandedCharacterIds.delete(character.id);
          sheetTabs.delete(character.id);
          logEvent("🗑️", `<b>${escapeHtml(getCurrentHandle())}</b> excluiu a ficha de <b>${escapeHtml(character.fullName)}</b>${others ? ` (criada por <b>${escapeHtml(character.creator || "?")}</b>)` : ""}.`);
        }
      });
    });
  }

  if (canEditDamage) {
    card.querySelectorAll('[data-action="dmg"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        const delta = parseInt(btn.dataset.delta, 10);
        const newDamage = clampDamage(damage + delta, maxDmg);
        campaignsAPI.patchCharacter(currentCampaign.id, character.id, { damage: newDamage })
          .then(() => logDamageEvent(damage, newDamage, character.fullName, maxDmg))
          .catch((err) => { console.error("Falha ao atualizar dano:", err); showCardError(err, "erro ao atualizar dano."); });
      });
    });
    const applyBtn = card.querySelector('[data-action="dmg-apply"]');
    const input = card.querySelector('[data-action="dmg-input"]');
    applyBtn.addEventListener("click", () => {
      const val = parseInt(input.value, 10);
      if (Number.isNaN(val)) return;
      const newDamage = clampDamage(val, maxDmg);
      campaignsAPI.patchCharacter(currentCampaign.id, character.id, { damage: newDamage })
        .then(() => logDamageEvent(damage, newDamage, character.fullName, maxDmg))
        .catch((err) => { console.error("Falha ao atualizar dano:", err); showCardError(err, "erro ao atualizar dano."); });
      input.value = "";
    });
  }

  if (canEditInjuries) {
    const saveBtn = card.querySelector('[data-action="save-injuries"]');
    const textarea = card.querySelector(".injuries-textarea");
    saveBtn.addEventListener("click", () => {
      campaignsAPI.patchCharacter(currentCampaign.id, character.id, { injuries: textarea.value.trim() })
        .then(() => logEvent("📝", `<b>${escapeHtml(getCurrentHandle())}</b> atualizou os ferimentos/limitações de <b>${escapeHtml(character.fullName)}</b>.`))
        .catch((err) => { console.error("Falha ao salvar ferimentos:", err); showCardError(err, "erro ao salvar ferimentos."); });
    });
  }

  if (canManageItems) {
    const addItemBtn = card.querySelector('[data-action="add-item"]');
    if (addItemBtn) {
      addItemBtn.addEventListener("click", () => openItemModal(character));
    }

    card.querySelectorAll('[data-action="item-inc"], [data-action="item-dec"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        const itemId = btn.dataset.itemId;
        const items = character.items || [];
        const idx = items.findIndex((it) => it.id === itemId);
        if (idx === -1) return;
        const delta = btn.dataset.action === "item-inc" ? 1 : -1;
        if (delta > 0 && limitsOn && carried >= cap) { showCardError(new Error("INVENTORY_FULL"), "inventário cheio."); return; }
        const item = items[idx];
        const newQty = item.quantity + delta;

        let newItems;
        if (newQty <= 0) {
          newItems = items.filter((it) => it.id !== itemId);
        } else {
          newItems = items.map((it) => it.id === itemId ? { ...it, quantity: newQty } : it);
        }

        campaignsAPI.patchCharacter(currentCampaign.id, character.id, { items: newItems })
          .then(() => logEvent(
            newQty <= 0 ? "🗑️" : (delta > 0 ? "📦" : "📦"),
            newQty <= 0
              ? `<b>${escapeHtml(getCurrentHandle())}</b> removeu <b>${escapeHtml(item.name)}</b> da ficha de <b>${escapeHtml(character.fullName)}</b> (quantidade zerada).`
              : `<b>${escapeHtml(getCurrentHandle())}</b> ${delta > 0 ? "aumentou" : "diminuiu"} <b>${escapeHtml(item.name)}</b> na ficha de <b>${escapeHtml(character.fullName)}</b> (agora x${newQty}).`
          ))
          .catch((err) => { console.error("Falha ao atualizar item:", err); showCardError(err, "erro ao atualizar item."); });
      });
    });

    card.querySelectorAll('[data-action="item-delete"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        const itemId = btn.dataset.itemId;
        const items = character.items || [];
        const item = items.find((it) => it.id === itemId);
        if (!item) return;
        const newItems = items.filter((it) => it.id !== itemId);
        campaignsAPI.patchCharacter(currentCampaign.id, character.id, { items: newItems })
          .then(() => logEvent("🗑️", `<b>${escapeHtml(getCurrentHandle())}</b> excluiu o item <b>${escapeHtml(item.name)}</b> da ficha de <b>${escapeHtml(character.fullName)}</b>.`))
          .catch((err) => { console.error("Falha ao excluir item:", err); showCardError(err, "erro ao excluir item."); });
      });
    });
  }

  if (canTransferItems) {
    card.querySelectorAll('[data-action="item-transfer"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        const itemId = btn.dataset.itemId;
        const item = (character.items || []).find((it) => it.id === itemId);
        if (!item) return;
        openTransferModal(character, item);
      });
    });

    card.querySelectorAll('[data-action="item-cure"]').forEach((btn) => {
      btn.addEventListener("click", async () => {
        const itemId = btn.dataset.itemId;
        const items = character.items || [];
        const item = items.find((it) => it.id === itemId);
        if (!item || item.quantity <= 0 || (damage <= 0 && !bleedNow)) return;
        if (!await checkActionAllowed(character, true)) return;
        if (!useSlot(character, "item")) return;
        if (sanityOn && insane && Math.random() < 0.5) {
          campaignsAPI.patchCharacter(currentCampaign.id, character.id, { items: HE.discardItem(items, itemId) })
            .then(() => logEvent("🌀", `<b>${escapeHtml(character.fullName)}</b>, INSANO, quebrou ou jogou fora <b>${escapeHtml(item.name)}</b>; o item foi perdido e não foi usado.`))
            .catch((err) => showCardError(err, "erro ao descartar item."));
          return;
        }

        const curePct = item.healPct ?? currentCampaign.curePercent ?? 30;
        const newDamage = clampDamage(damage - curePct, maxDmg);
        const newQuantity = item.quantity - 1;
        const newItems = newQuantity <= 0
          ? items.filter((it) => it.id !== itemId)
          : items.map((it) => it.id === itemId ? { ...it, quantity: newQuantity } : it);

        campaignsAPI.patchCharacter(currentCampaign.id, character.id, bleedNow ? { items: newItems, damage: newDamage, bleeding: null } : { items: newItems, damage: newDamage })
          .then(() => { logEvent("💉", `<b>${escapeHtml(getCurrentHandle())}</b> usou <b>${escapeHtml(item.name)}</b> em <b>${escapeHtml(character.fullName)}</b>: dano de ${damage}% para ${newDamage}%.`); spendActionFx(character, {}); showResultOverlay(healCardHtml({ itemName: item.name, who: character.fullName, before: damage, after: newDamage, stoppedBleed: bleedNow, pctApplied: damage - newDamage, by: getCurrentHandle() }), { title: "cura" }); })
          .catch((err) => { console.error("Falha ao usar item de cura:", err); showCardError(err, "erro ao usar item."); });
      });
    });

    if (hungerThirstOn) {
      card.querySelectorAll('[data-action="item-consume"]').forEach((btn) => {
        btn.addEventListener("click", async () => {
          const itemId = btn.dataset.itemId;
          const items = character.items || [];
          const item = items.find((it) => it.id === itemId);
          if (!item || item.quantity <= 0) return;
          if (!await checkActionAllowed(character, true)) return;
          if (!useSlot(character, "item")) return;
          if (sanityOn && insane && Math.random() < 0.5) {
            campaignsAPI.patchCharacter(currentCampaign.id, character.id, { items: HE.discardItem(items, itemId) })
              .then(() => logEvent("🌀", `<b>${escapeHtml(character.fullName)}</b>, INSANO, quebrou ou jogou fora <b>${escapeHtml(item.name)}</b>; o item foi perdido e não foi consumido.`))
              .catch((err) => showCardError(err, "erro ao descartar item."));
            return;
          }

          const newQuantity = item.quantity - 1;
          const newItems = newQuantity <= 0
            ? items.filter((it) => it.id !== itemId)
            : items.map((it) => it.id === itemId ? { ...it, quantity: newQuantity } : it);

          const patch = { items: newItems };
          let statText = "";
          if (item.category === "alimento") {
            const newHunger = Math.min(3, hunger + 1);
            patch.hunger = newHunger;
            statText = `fome: ${newHunger}/3`;
          } else if (item.category === "bebida") {
            const newThirst = Math.min(3, thirst + 1);
            patch.thirst = newThirst;
            statText = `sede: ${newThirst}/3`;
          }

          campaignsAPI.patchCharacter(currentCampaign.id, character.id, patch)
            .then(() => { logEvent("🍽️", `<b>${escapeHtml(getCurrentHandle())}</b> consumiu <b>${escapeHtml(item.name)}</b> em <b>${escapeHtml(character.fullName)}</b> (${statText}).`); spendActionFx(character, {}); })
            .catch((err) => { console.error("Falha ao consumir item:", err); showCardError(err, "erro ao consumir item."); });
        });
      });
    }
  }

  card.querySelectorAll('[data-action="item-herb"]').forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = (character.items || []).find((it) => it.id === btn.dataset.itemId);
      if (!item) return;
      applyHerbUse(character, [item.id], [item.category], (err) => showCardError(err, "erro ao usar erva."));
    });
  });
  card.querySelectorAll('[data-action="attr-roll"]').forEach((btn) => {
    btn.addEventListener("click", () => {
      attrMenu = (attrMenu && attrMenu.charId === character.id && attrMenu.attr === btn.dataset.attr) ? null : { charId: character.id, attr: btn.dataset.attr };
      applyCharacterFilter();
    });
  });
  card.querySelectorAll('[data-action="attr-test"]').forEach((btn) => {
    btn.addEventListener("click", () => rollAttributeFromSheet(character, menuAttr, btn.dataset.test, card));
  });
  const pureBtn = card.querySelector('[data-action="pure-roll"]');
  if (pureBtn) pureBtn.addEventListener("click", () => rollPureDie(character));
  card.querySelectorAll("[data-dice-mode]").forEach((btn) => btn.addEventListener("click", () => {
    diceUI.mode = btn.dataset.diceMode;
    localStorage.setItem("rl_dice_mode", diceUI.mode);
    attrRollResults.delete(character.id);
    applyCharacterFilter();
  }));
  const attrCancel = card.querySelector('[data-action="attr-cancel"]');
  if (attrCancel) attrCancel.addEventListener("click", () => { attrMenu = null; applyCharacterFilter(); });

  const mixBtn = card.querySelector('[data-action="mix-herbs"]');
  if (mixBtn) mixBtn.addEventListener("click", () => openMixModal(character));

  if (canEditDamage) {
    const startBtn = card.querySelector('[data-action="bleed-start"]');
    if (startBtn) startBtn.addEventListener("click", () => {
      campaignsAPI.patchCharacter(currentCampaign.id, character.id, { bleeding: { startedAt: Date.now(), ticksApplied: 0 } })
        .then(() => logEvent("🩸", `<b>${escapeHtml(character.fullName)}</b> começou a sangrar (ativado por <b>${escapeHtml(getCurrentHandle())}</b>) — 5% de dano a cada 10 min, por 1 hora.`))
        .catch((err) => { console.error(err); showCardError(err, "erro ao iniciar sangramento."); });
    });
    const stopBtn = card.querySelector('[data-action="bleed-stop"]');
    if (stopBtn) stopBtn.addEventListener("click", () => {
      campaignsAPI.patchCharacter(currentCampaign.id, character.id, { bleeding: null })
        .then(() => logEvent("🩹", `<b>${escapeHtml(getCurrentHandle())}</b> estancou o sangramento de <b>${escapeHtml(character.fullName)}</b>.`))
        .catch((err) => { console.error(err); showCardError(err, "erro ao parar sangramento."); });
    });
    card.querySelectorAll('[data-action="san"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        const newSan = Math.max(0, Math.min(100, sanity + parseInt(btn.dataset.delta, 10)));
        if (newSan === sanity) return;
        campaignsAPI.patchCharacter(currentCampaign.id, character.id, { sanity: newSan })
          .then(() => {
            logEvent("🌀", `<b>${escapeHtml(getCurrentHandle())}</b> ${newSan > sanity ? "aumentou" : "reduziu"} o abalo mental de <b>${escapeHtml(character.fullName)}</b>: sanidade ${sanity}% → ${newSan}%.`);
            if (newSan >= 100 && sanity < 100) logEvent("🌀", `<b>${escapeHtml(character.fullName)}</b> perdeu o juízo e ficou <b>INSANO</b>.`);
          })
          .catch((err) => { console.error(err); showCardError(err, "erro ao atualizar sanidade."); });
      });
    });
  }

  if (canEditHungerThirst && hungerThirstOn) {
    card.querySelectorAll('[data-action="ht-inc"], [data-action="ht-dec"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        const stat = btn.dataset.stat; // "hunger" | "thirst"
        const delta = btn.dataset.action === "ht-inc" ? 1 : -1;
        const current = stat === "hunger" ? hunger : thirst;
        const label = stat === "hunger" ? "fome" : "sede";

        if (delta > 0 && current >= 3) return; // já no máximo, nada a fazer

        const newValue = Math.max(0, Math.min(3, current + delta));
        const alreadyZero = delta < 0 && current === 0;

        const patch = {};
        if (newValue !== current) patch[stat] = newValue;

        let penaltyPct = 0;
        let newDamage = damage;
        if (alreadyZero) {
          penaltyPct = currentCampaign.htDamagePenalty ?? 10;
          newDamage = clampDamage(damage + penaltyPct, maxDmg);
          if (newDamage !== damage) patch.damage = newDamage;
        }

        if (Object.keys(patch).length === 0) return;

        campaignsAPI.patchCharacter(currentCampaign.id, character.id, patch)
          .then(() => {
            if (alreadyZero && patch.damage !== undefined) {
              logEvent(stat === "hunger" ? "🍗" : "💧", `<b>${escapeHtml(character.fullName)}</b> já estava com ${label} zerada e sofreu +${penaltyPct}% de dano (aplicado por <b>${escapeHtml(getCurrentHandle())}</b>) — agora em ${newDamage}%.`);
              if (newDamage >= maxDmg && damage < maxDmg) {
                logEvent("☠️", `<b>${escapeHtml(character.fullName)}</b> morreu.`);
              }
            } else {
              logEvent(stat === "hunger" ? "🍗" : "💧", `<b>${escapeHtml(getCurrentHandle())}</b> ${delta > 0 ? "aumentou" : "diminuiu"} ${label} de <b>${escapeHtml(character.fullName)}</b> para ${newValue}/3.`);
            }
          })
          .catch((err) => { console.error("Falha ao atualizar fome/sede:", err); showCardError(err, "erro ao atualizar fome/sede."); });
      });
    });
  }

  if (combatMode) bindPercyCard(card, character);
  if (hgOn) bindHungerCard(card, character);
  if (percyOn) bindImpostor(card, character);
  applyAura(card, character, { dead, insane, bleeding: !!bleedNow });
  return card;
}

// ============================================================
// REGRAS OPCIONAIS DA CAMPANHA: dados por campanha (D6 / D20 + atributos),
// sanidade, sangramento, ervas e mistura de ervas
// ============================================================

function fmtCountdown(ms){
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}min ${String(total % 60).padStart(2, "0")}s`;
}

function herbUsable(category, damage, bleedNow, sanity, infected){
  const e = herbEffect([category]);
  return (e.heal && damage > 0) || (e.stopBleed && (!!bleedNow || !!infected)) || (e.sanity > 0 && sanity > 0);
}

function populateItemCategories(){
  // ervas não são categorias: aparecem como "item pronto" (ver populateItemPresets)
  const percyOn = isPercy(currentCampaign), hgOn = isHunger(currentCampaign);
  itemCategory.innerHTML = Object.entries(ITEM_CATEGORIES)
    .filter(([key]) => !HERBS[key] && key !== "erva_preta")
    .filter(([key]) => hgOn ? key !== "magico" : (percyOn ? !["alimento", "bebida"].includes(key) : !["armadura", "escudo", "magico"].includes(key)))
    .map(([key, c]) => `<option value="${key}">${c.icon} ${c.label}</option>`).join("");
}

// itens prontos (ervas): nome e descrição curta já vêm preenchidos
let presetApplied = false;

function herbPresetDescription(key){
  const txt = herbEffectText([key], currentCampaign.curePercent ?? 30) + (isHunger(currentCampaign) && key === "erva_vermelha" ? " e cura a infecção" : "");
  return txt.charAt(0).toUpperCase() + txt.slice(1) + ".";
}

function populateItemPresets(){
  const herbsOn = !!(currentCampaign && currentCampaign.herbsEnabled);
  const hgOn = isHunger(currentCampaign);
  const pjOn = isPercy(currentCampaign);
  itemPresetBlock.hidden = !herbsOn && !hgOn && !pjOn;
  itemPreset.innerHTML = `<option value="">— item personalizado —</option>` +
    (hgOn ? catalogPresets() : "") +
    (pjOn ? percyPresetOptions() : "") +
    (herbsOn ? `<optgroup label="🌿 Ervas">${Object.entries(HERBS).map(([k, h]) => `<option value="${k}">${h.icon} ${h.label}</option>`).join("")}</optgroup>` : "");
  itemPreset.value = "";
  itemCategoryBlock.hidden = false;
  presetApplied = false;
}

// prévia do item pronto do Percy Jackson (dado, absorção, cargas, valor sugerido)
function showPercyPreview(key){
  let box = document.getElementById("itemPresetPreview");
  if (!box) {
    box = document.createElement("div");
    box.id = "itemPresetPreview"; box.className = "item-preset-preview";
    itemPresetBlock.appendChild(box);
  }
  const built = key ? buildPercyItem(key, 1) : null;
  box.hidden = !built;
  if (!built) { box.innerHTML = ""; return; }
  const c = PERCY_BY_KEY[key];
  box.innerHTML = `<div class="item-tags">${itemMeta(built, itemModalCharacter || {})}</div>
    <span class="item-preset-tier tier-${c.tier}">${TIER_LABEL[c.tier]}</span>${c.price ? ` <span class="scene-hint">valor sugerido: ${c.price} dracmas de ouro</span>` : ""}`;
}

itemPreset.addEventListener("change", () => {
  const key = itemPreset.value;
  showPercyPreview(key && key.startsWith("pj:") ? key.slice(3) : "");
  if (key && key.startsWith("pj:")) {
    const info = percyItemInfo(key.slice(3));
    itemName.value = info.name;
    itemDescription.value = info.desc;
    itemCategoryBlock.hidden = true;
    presetApplied = true;
  } else if (key && key.startsWith("hg:")) {
    const info = HE.itemInfo(key.slice(3));
    itemName.value = info.name;
    itemDescription.value = info.desc;
    itemCategoryBlock.hidden = true;
    presetApplied = true;
  } else if (key) {
    itemName.value = HERBS[key].label;
    itemDescription.value = herbPresetDescription(key);
    itemCategoryBlock.hidden = true;
    presetApplied = true;
  } else {
    if (presetApplied) { itemName.value = ""; itemDescription.value = ""; }
    itemCategoryBlock.hidden = false;
    presetApplied = false;
  }
});

// ---------- ervas ----------
async function applyHerbUse(character, consumeIds, types, onError){
  if (!await checkActionAllowed(character, true)) return false;
  if (!useSlot(character, "item")) return false;
  if (currentCampaign.sanityEnabled && Math.round(character.sanity || 0) >= 100 && Math.random() < 0.5) {
    const lostId = consumeIds[Math.floor(Math.random() * consumeIds.length)];
    const lost = (character.items || []).find((i) => i.id === lostId);
    return campaignsAPI.patchCharacter(currentCampaign.id, character.id, { items: HE.discardItem(character.items, lostId) })
      .then(() => { logEvent("🌀", `<b>${escapeHtml(character.fullName)}</b>, INSANO, quebrou ou jogou fora <b>${escapeHtml(lost ? lost.name : "o item")}</b>; não conseguiu usar.`); return true; })
      .catch((err) => { if (onError) onError(err); return false; });
  }
  const max = maxDamageOf(character);
  const healPct = currentCampaign.curePercent ?? 30;
  const e = herbEffect(types, healPct);
  if (isHunger(currentCampaign)) {      // passiva do Distrito 11: ervas mais eficientes
    const hb = HE.herbBonusPct(character);
    if (hb) { e.healAmount = Math.round(e.healAmount * (100 + hb) / 100); e.sanity = Math.round(e.sanity * (100 + hb) / 100); }
  }
  const oldDamage = clampDamage(character.damage || 0, max);
  const oldSanity = Math.max(0, Math.min(100, Math.round(character.sanity || 0)));

  const used = [];
  let items = [...(character.items || [])];
  consumeIds.forEach((id) => {
    const it = items.find((x) => x.id === id);
    if (!it) return;
    used.push(it);
    items = it.quantity - 1 <= 0
      ? items.filter((x) => x.id !== id)
      : items.map((x) => x.id === id ? { ...x, quantity: x.quantity - 1 } : x);
  });

  const patch = { items };
  const parts = [];
  if (e.heal) { const nd = clampDamage(oldDamage - e.healAmount, max); patch.damage = nd; parts.push(`vida ${oldDamage}% → ${nd}%`); }
  if (e.stopBleed && character.bleeding) { patch.bleeding = null; parts.push("sangramento parado"); }
  if (e.stopBleed && character.infection) { patch.infection = null; parts.push("infecção curada"); }
  if (e.sanity) { const ns = Math.max(0, oldSanity - e.sanity); patch.sanity = ns; parts.push(`sanidade ${oldSanity}% → ${ns}%`); }

  if (e.bonus) parts.push(`mistura de ${types.length} ervas: +${e.bonus}% de eficiência`);
  const names = used.map((u) => `<b>${escapeHtml(u.name)}</b>`).join(" + ");
  const icon = types.length > 1 ? "🧪" : (HERBS[types[0]] ? HERBS[types[0]].icon : "🌿");
  return campaignsAPI.patchCharacter(currentCampaign.id, character.id, patch)
    .then(() => {
      logEvent(icon, `<b>${escapeHtml(getCurrentHandle())}</b> ${types.length > 1 ? "misturou e usou" : "usou"} ${names} em <b>${escapeHtml(character.fullName)}</b>${parts.length ? `: ${parts.join(", ")}` : ""}.`);
      spendActionFx(character, {});
      return true;
    })
    .catch((err) => { console.error("Falha ao usar erva:", err); if (onError) onError(err); return false; });
}

let mixCharId = null;

function mixHerbOptions(character){
  const byCat = new Map();
  (character.items || []).filter((i) => HERBS[i.category] && i.quantity > 0).forEach((i) => {
    if (!byCat.has(i.category)) byCat.set(i.category, { itemId: i.id, qty: 0 });
    byCat.get(i.category).qty += i.quantity;
  });
  return [...byCat.entries()].map(([cat, v]) => ({ cat, itemId: v.itemId, qty: v.qty }));
}

// ervas escolhidas no formulário (A e B obrigatórias, C opcional)
function mixSelection(){
  return [mixHerbA.value, mixHerbB.value, mixHerbC.value].filter(Boolean);
}

function updateMixEffect(){
  const types = mixSelection();
  const healPct = currentCampaign.curePercent ?? 30;
  const dup = new Set(types).size !== types.length;
  const tip = `Mistura de 2 ervas: +${HERB_MIX_BONUS[2]}% de eficiência · mistura de 3 ervas: +${HERB_MIX_BONUS[3]}% de eficiência.`;
  if (dup || types.length < 2) {
    mixEffect.textContent = (dup ? "escolha ervas de cores diferentes." : "escolha pelo menos duas ervas.") + "\n" + tip;
    mixSubmit.disabled = true;
    return;
  }
  const e = herbEffect(types, healPct);
  const parts = [];
  if (e.heal) parts.push(`restaura ${e.healAmount}% de vida (base ${healPct}%)`);
  if (e.stopBleed) parts.push("para o sangramento");
  if (e.sanity) parts.push(`restaura ${e.sanity}% de sanidade (base ${HERB_SANITY_RESTORE}%)`);
  mixEffect.textContent = `efeito: ${parts.join(", ")}.\n` +
    `Mistura de ${types.length} ervas: +${e.bonus}% de eficiência já incluído acima.` +
    (types.length === 2 ? `\nCom uma terceira erva a eficiência sobe para +${HERB_MIX_BONUS[3]}%.` : "");
  mixSubmit.disabled = false;
}

function openMixModal(character){
  mixCharId = character.id;
  const opts = mixHerbOptions(character);
  mixError.textContent = "";
  if (opts.length < 2) {
    mixHerbA.innerHTML = ""; mixHerbB.innerHTML = ""; mixHerbC.innerHTML = ""; mixEffect.textContent = "";
    mixError.textContent = "é preciso ter ervas de pelo menos duas cores diferentes no inventário.";
    mixSubmit.disabled = true;
  } else {
    const html = opts.map((o) => `<option value="${o.cat}">${HERBS[o.cat].icon} ${HERBS[o.cat].label} (x${o.qty})</option>`).join("");
    mixHerbA.innerHTML = html; mixHerbB.innerHTML = html;
    mixHerbC.innerHTML = `<option value="">— nenhuma (mistura de 2) —</option>` + html;
    mixHerbA.value = opts[0].cat; mixHerbB.value = opts[1].cat; mixHerbC.value = "";
    updateMixEffect();
  }
  mixModal.classList.remove("hidden");
}
function closeMixModal(){ mixModal.classList.add("hidden"); mixCharId = null; }

mixHerbA.addEventListener("change", updateMixEffect);
mixHerbB.addEventListener("change", updateMixEffect);
mixHerbC.addEventListener("change", updateMixEffect);
mixModalClose.addEventListener("click", closeMixModal);
mixSubmit.addEventListener("click", async () => {
  const fresh = lastCharacterList.find((c) => c.id === mixCharId);
  if (!fresh || !currentCampaign) return;
  const types = mixSelection();
  if (types.length < 2 || new Set(types).size !== types.length) { mixError.textContent = "escolha 2 ou 3 ervas de cores diferentes."; return; }
  const opts = mixHerbOptions(fresh);
  const found = types.map((t) => opts.find((o) => o.cat === t));
  if (found.some((f) => !f)) { mixError.textContent = "essas ervas não estão mais no inventário."; return; }
  mixSubmit.disabled = true;
  const ok = await applyHerbUse(fresh, found.map((f) => f.itemId), types, (err) => { mixError.textContent = describeError(err, "erro ao misturar."); });
  mixSubmit.disabled = false;
  if (ok) closeMixModal();
});

// ---------- atributos (D20) na criação da ficha ----------
let attrDraft = {};

function setupAttrBlock(character){
  const d20 = !!(currentCampaign && currentCampaign.diceSystem === "d20");
  if (!d20 || character) { charAttrBlock.hidden = true; charAttrBlock.innerHTML = ""; return; }
  attrDraft = {};
  ATTRS.forEach((a) => { attrDraft[a.key] = 0; });
  charAttrBlock.hidden = false;
  renderAttrBlock();
}

function renderAttrBlock(){
  const used = ATTRS.reduce((s, a) => s + attrDraft[a.key], 0);
  const left = ATTR_POINTS_TOTAL - used;
  charAttrBlock.innerHTML = `
    <span class="modal-label">atributos — distribua ${ATTR_POINTS_TOTAL} pontos (máx. ${ATTR_MAX} cada)</span>
    <p class="attr-left ${left === 0 ? "done" : ""}">pontos restantes: <b>${left}</b> / ${ATTR_POINTS_TOTAL}</p>
    <div class="attr-budget" aria-hidden="true">${Array.from({ length: ATTR_POINTS_TOTAL }, (_, i) => `<i class="${i < used ? "used" : ""}"></i>`).join("")}</div>
    ${ATTRS.map((a) => `
      <div class="attr-row">
        <div class="attr-info"><span class="attr-name">${icon(a.key)} ${a.label}</span>${attrPips(attrDraft[a.key])}<span class="attr-desc">${escapeHtml(a.desc)}</span></div>
        <div class="attr-ctrl">
          <button type="button" class="btn-mini" data-attr="${a.key}" data-d="-1">-</button>
          <span class="attr-val">${attrDraft[a.key]}</span>
          <button type="button" class="btn-mini" data-attr="${a.key}" data-d="1">+</button>
        </div>
      </div>`).join("")}
    <p class="modal-rules">depois de criada, a ficha não permite mais alterar os atributos.</p>`;
  charAttrBlock.querySelectorAll("[data-attr]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const k = btn.dataset.attr;
      const d = parseInt(btn.dataset.d, 10);
      const next = attrDraft[k] + d;
      const usedNow = ATTRS.reduce((s, a) => s + attrDraft[a.key], 0);
      if (next < 0 || next > ATTR_MAX) return;
      if (d > 0 && usedNow >= ATTR_POINTS_TOTAL) return;
      attrDraft[k] = next;
      renderAttrBlock();
    });
  });
}

// ---------- painel de regras (narrador liga/desliga; pode ser recolhido) ----------
// no celular o painel de regras começa recolhido (a menos que o narrador já tenha escolhido)
let rulesCollapsed = (() => { const v = localStorage.getItem("rl_rules_collapsed"); return v === null ? !!(window.matchMedia && matchMedia("(max-width: 640px)").matches) : v === "1"; })();

function renderRulesPanel(campaign){
  const isNarrator = isCurrentUserCampaignCreator(campaign);
  const sanityOn = !!campaign.sanityEnabled, bleedOn = !!campaign.bleedingEnabled, herbsOn = !!campaign.herbsEnabled;
  const htOn = !!campaign.hungerThirstEnabled;
  const d20 = campaign.diceSystem === "d20";
  const percyRule = !!campaign.percyEnabled && d20;
  const hgRule = !!campaign.hungerGamesEnabled && d20;

  if (!isNarrator && !sanityOn && !bleedOn && !herbsOn && !htOn && !d20 && !percyRule && !hgRule) {
    rulesPanelEl.hidden = true; rulesPanelEl.innerHTML = "";
    return;
  }

  const summary = [d20 ? "D20" : "D6", percyRule && "Percy Jackson", hgRule && "Jogos Vorazes", htOn && "fome/sede", sanityOn && "sanidade", bleedOn && "sangramento", herbsOn && "ervas"].filter(Boolean).join(" · ");

  const row = (key, on, label, desc, disabled) => `
    <div class="rule-row">
      <div class="rule-text"><span class="rule-label">${label}</span><span class="rule-desc">${desc}</span></div>
      ${isNarrator
        ? `<button class="ht-switch ${on ? "on" : ""}" data-rule="${key}" ${disabled ? "disabled" : ""} aria-pressed="${on}"><span class="ht-switch-knob"></span></button>`
        : `<span class="ht-status-badge ${on ? "on" : ""}">${on ? "ativo" : "inativo"}</span>`}
    </div>`;

  rulesPanelEl.hidden = false;
  rulesPanelEl.classList.toggle("collapsed", rulesCollapsed);
  rulesPanelEl.innerHTML = `
    <div class="ht-panel-bar rules-bar" data-rules-toggle role="button" tabindex="0" aria-expanded="${!rulesCollapsed}" title="recolher / expandir">
      <div class="terminal-dots"><span></span><span></span><span></span></div>
      <span class="ht-panel-title">/etc/regras.cfg</span>
      <span class="rules-summary">${summary}</span>
      <span class="rules-chevron">▾</span>
    </div>
    <div class="ht-panel-body">
      <div class="rule-row">
        <div class="rule-text"><span class="rule-label">🎲 sistema de dados</span><span class="rule-desc">D6 (com as 3 variações) ou D20 com atributos — em campanhas D20, cada ficha nova distribui 10 pontos entre os 5 atributos.</span></div>
        ${isNarrator
          ? `<select class="modal-select rule-select" data-rule-dice><option value="d6" ${!d20 ? "selected" : ""}>D6</option><option value="d20" ${d20 ? "selected" : ""}>D20 + atributos</option></select>`
          : `<span class="ht-status-badge on">${d20 ? "D20" : "D6"}</span>`}
      </div>
      ${row("hunger", htOn, "🍗 fome &amp; 💧 sede", "Cada ficha ganha duas barras de 3 níveis. Alimentos e bebidas do inventário recuperam 1 nível.", hgRule)}
      ${isNarrator && htOn ? `
        <div class="ht-penalty-row">
          <span class="ht-penalty-label">dano ao perder fome/sede já zerada:</span>
          <input type="number" id="htPenaltyInput" class="damage-input" min="0" max="100" value="${campaign.htDamagePenalty ?? 10}">
          <span class="ht-penalty-suffix">%</span>
          <button class="btn-mini" id="htPenaltySave">salvar</button>
        </div>
        <div class="ht-bulk-row">
          <span class="ht-bulk-label">ação em massa, todas as fichas:</span>
          <button class="btn-mini" id="htBulkHungerMinus">🍗 -1 fome</button>
          <button class="btn-mini" id="htBulkThirstMinus">💧 -1 sede</button>
        </div>` : ""}
      ${row("sanity", sanityOn, "🌀 sanidade", "Ao chegar em 100% o personagem fica insano: perde o juízo, não luta direito, pode ferir os colegas e chama atenção.", hgRule)}
      ${row("bleeding", bleedOn, "🩸 sangramento", "Estados ligados ao dano: Normal (até 50%), Mancando (51–80%) e No Chão (81–99%). O narrador pode marcar um personagem como Sangrando: 5% de dano a cada 10 min durante 1 hora (30% no total).", hgRule)}
      ${row("herbs", herbsOn, "🌿 ervas", "Exige sanidade ou sangramento ativos. Itens prontos: 🌿 Verde restaura vida, mas não para o sangramento · 🌺 Vermelha para o sangramento · 🫐 Azul restaura 20% de sanidade · podem ser misturadas 2 ou 3 de cores diferentes (+25% de eficiência com 2, +35% com 3) — narrador ou dono da ficha.", (!(sanityOn || bleedOn) && !herbsOn) || hgRule)}
      ${row("hunger_games", hgRule, "🏹 sistema Jogos Vorazes", "Arena de tributos: <b>Distrito</b> (1–12, máx. 3 fichas cada) com passiva, <b>Cornucópia</b> com armas e suprimentos limitados, <b>presentes de patrocinadores</b> sorteados por local, <b>locais da arena</b> (norte, sul, leste, oeste), <b>eventos de arena</b> por região, <b>Ameaças</b> (NPCs e bestantes), infecção e <b>Erva Preta</b>. Exige D20. Liga também fome/sede, sanidade, sangramento e ervas, e <b>muda todas as fichas</b>. Substitui o Percy Jackson.", !d20)}
      ${row("percy", percyRule, "🏛️ sistema Percy Jackson", "Fichas de semideuses: parente divino (16 deuses), poderes, presente divino, soco, armas e armaduras, dracmas e ataques com alvo. Exige D20. <b>Muda todas as fichas da campanha</b> (ponto forte/fraco viram personalidade; alimento e bebida saem do inventário).", !d20)}
      ${isNarrator ? `
        <div class="rule-row">
          <div class="rule-text"><span class="rule-label">💉 cura padrão dos itens de categoria "cura"</span><span class="rule-desc">Quanto de dano cada item de cura reduz ao ser usado (e consumido).</span></div>
          <div class="rule-inline">
            <input type="number" id="curePercentInput" class="damage-input" min="1" max="100" value="${campaign.curePercent ?? 30}">
            <span class="ht-penalty-suffix">%</span>
            <button class="btn-mini" id="curePercentSave">salvar</button>
          </div>
        </div>` : ""}
      <p class="rules-error" id="htError"></p>
    </div>`;

  const errEl = rulesPanelEl.querySelector("#htError");

  // recolher / expandir
  rulesPanelEl.querySelectorAll(".rule-desc").forEach((d) => d.addEventListener("click", () => d.classList.toggle("open")));
  const bar = rulesPanelEl.querySelector("[data-rules-toggle]");
  const toggleCollapse = () => {
    rulesCollapsed = !rulesCollapsed;
    localStorage.setItem("rl_rules_collapsed", rulesCollapsed ? "1" : "0");
    rulesPanelEl.classList.toggle("collapsed", rulesCollapsed);
    bar.setAttribute("aria-expanded", String(!rulesCollapsed));
  };
  bar.addEventListener("click", toggleCollapse);
  bar.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); toggleCollapse(); }
  });

  rulesPanelEl.querySelectorAll("[data-rule]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const key = btn.dataset.rule;
      const patch = {};
      let label = "";
      if (key === "hunger") { patch.hungerThirstEnabled = !htOn; label = "fome e sede"; }
      if (key === "sanity") { patch.sanityEnabled = !sanityOn; label = "sanidade"; if (!patch.sanityEnabled && !bleedOn) patch.herbsEnabled = false; }
      if (key === "bleeding") { patch.bleedingEnabled = !bleedOn; label = "sangramento"; if (!patch.bleedingEnabled && !sanityOn) patch.herbsEnabled = false; }
      if (key === "herbs") { patch.herbsEnabled = !herbsOn; label = "ervas"; }
      if (key === "percy") {
        if (!percyRule && !await showConfirm("Ativar o sistema Percy Jackson?\n\nIsso muda TODAS as fichas da campanha: ponto forte/fraco viram personalidade, cada semideus passa a ter parente divino, poderes, presente divino, soco e dracmas, e alimento/bebida saem do inventário.\n\nFichas já existentes precisam que o dono escolha o parente divino (botão ✎ na ficha).")) return;
        patch.percyEnabled = !percyRule; label = "Percy Jackson (semideuses)";
        if (patch.percyEnabled) patch.hungerGamesEnabled = false;
      }
      if (key === "hunger_games") {
        if (!hgRule && !await showConfirm("Ativar o sistema Jogos Vorazes?\n\nIsso muda TODAS as fichas da campanha: cada tributo passa a ter Distrito (máx. 3 por distrito) e passiva, a Cornucópia e a arena ganham painel próprio, o bestiário vira Ameaças e a campanha liga fome/sede, sanidade, sangramento e ervas.\n\nFichas já existentes precisam que o dono escolha o distrito (botão ✎ na ficha). O sistema Percy Jackson será desligado.")) return;
        patch.hungerGamesEnabled = !hgRule; label = "Jogos Vorazes";
        if (patch.hungerGamesEnabled) Object.assign(patch, { percyEnabled: false, hungerThirstEnabled: true, sanityEnabled: true, bleedingEnabled: true, herbsEnabled: true });
      }
      const turnedOn = Object.values(patch)[0];
      btn.disabled = true;
      try {
        await campaignsAPI.patchCampaign(campaign.id, patch);
        logEvent("⚙️", `<b>${escapeHtml(getCurrentHandle())}</b> ${turnedOn ? "ativou" : "desativou"} o sistema de ${label}.`);
      } catch (err) {
        console.error("Falha ao alterar regra:", err);
        errEl.textContent = describeError(err, "erro ao alterar a regra.");
        btn.disabled = false;
      }
    });
  });

  const diceSel = rulesPanelEl.querySelector("[data-rule-dice]");
  if (diceSel) diceSel.addEventListener("change", async () => {
    try {
      await campaignsAPI.patchCampaign(campaign.id, diceSel.value === "d20" ? { diceSystem: "d20" } : { diceSystem: diceSel.value, percyEnabled: false, hungerGamesEnabled: false });
      logEvent("⚙️", `<b>${escapeHtml(getCurrentHandle())}</b> mudou o sistema de dados da campanha para <b>${diceSel.value === "d20" ? "D20 + atributos" : "D6"}</b>.`);
    } catch (err) {
      console.error("Falha ao mudar o sistema de dados:", err);
      errEl.textContent = describeError(err, "erro ao mudar o sistema de dados.");
    }
  });

  const penaltySaveBtn = rulesPanelEl.querySelector("#htPenaltySave");
  if (penaltySaveBtn) penaltySaveBtn.addEventListener("click", async () => {
    const val = parseInt(rulesPanelEl.querySelector("#htPenaltyInput").value, 10);
    if (!Number.isFinite(val) || val < 0 || val > 100) { errEl.textContent = "informe uma porcentagem entre 0 e 100."; return; }
    errEl.textContent = "";
    penaltySaveBtn.disabled = true;
    try {
      await campaignsAPI.patchCampaign(campaign.id, { htDamagePenalty: val });
      logEvent("⚙️", `<b>${escapeHtml(getCurrentHandle())}</b> definiu a penalidade de dano por fome/sede zerada em ${val}%.`);
    } catch (err) {
      console.error("Falha ao salvar penalidade:", err);
      errEl.textContent = describeError(err, "erro ao salvar penalidade.");
    }
    penaltySaveBtn.disabled = false;
  });

  const cureSaveBtn = rulesPanelEl.querySelector("#curePercentSave");
  if (cureSaveBtn) cureSaveBtn.addEventListener("click", async () => {
    const val = parseInt(rulesPanelEl.querySelector("#curePercentInput").value, 10);
    if (!Number.isFinite(val) || val < 1 || val > 100) { errEl.textContent = "informe uma porcentagem de cura entre 1 e 100."; return; }
    errEl.textContent = "";
    cureSaveBtn.disabled = true;
    try {
      await campaignsAPI.patchCampaign(campaign.id, { curePercent: val });
      logEvent("💉", `<b>${escapeHtml(getCurrentHandle())}</b> definiu a cura padrão dos itens de cura em ${val}%.`);
    } catch (err) {
      console.error("Falha ao salvar cura padrão:", err);
      errEl.textContent = describeError(err, "erro ao salvar a cura padrão.");
    }
    cureSaveBtn.disabled = false;
  });

  const bulkHunger = rulesPanelEl.querySelector("#htBulkHungerMinus");
  if (bulkHunger) bulkHunger.addEventListener("click", () => bulkAdjustAll("hunger", -1, "fome", "🍗"));
  const bulkThirst = rulesPanelEl.querySelector("#htBulkThirstMinus");
  if (bulkThirst) bulkThirst.addEventListener("click", () => bulkAdjustAll("thirst", -1, "sede", "💧"));
}

// ---------- rolagem de dados dentro da campanha ----------
const diceUI = { mode: localStorage.getItem("rl_dice_mode") || DEFAULT_MODE, rolling: false };
if (!DICE_TABLES[diceUI.mode]) diceUI.mode = DEFAULT_MODE;

// resultado de atributo mostrado dentro de cada ficha + menu de teste aberto
const attrRollResults = new Map();
let attrMenu = null; // { charId, attr }

function d6ResultHtml(r){
  const table = DICE_TABLES[r.mode] || DICE_TABLES[DEFAULT_MODE];
  const entry = table.entries[r.value];
  return `<div class="dice-result-card">
    <div class="dice-big">${r.value}</div>
    <div class="dice-outcome"><b>${entry.emoji} ${escapeHtml(entry.title)}</b><p>${escapeHtml(entry.desc)}</p></div>
  </div>`;
}

function d20ResultHtml(r){
  const cls = r.success === true ? "ok" : (r.success === false ? "fail" : "");
  const verdict = r.test ? (r.success ? "✔ SUCESSO" : "✖ FALHA") : "resultado";
  // destaque só visual: 20 ou 1 no dado (o resultado do teste continua sendo o total vs. dificuldade)
  const nat = r.die === 20 ? "nat20" : (r.die === 1 ? "nat1" : "");
  const natTag = nat === "nat20" ? `<span class="dice-nat">20 NATURAL</span>` : (nat === "nat1" ? `<span class="dice-nat">1 NATURAL</span>` : "");
  return `<div class="dice-result-card ${cls} ${nat}">
    <div class="dice-big">${r.total}</div>
    <div class="dice-outcome">${natTag}<b>${verdict}</b><p>${escapeHtml(d20Message(r))}</p></div>
  </div>`;
}

// cor do brilho do dado depois que ele para (20/1 naturais têm prioridade sobre sucesso/falha)
function d20Tone(r){
  if (r.die === 20) return "nat20";
  if (r.die === 1) return "nat1";
  return r.success === true ? "ok" : (r.success === false ? "fail" : "");
}
function d6Tone(entry){
  return ({ "🔴": "nat1", "🟠": "fail", "⚔️": "fail", "🟣": "ok", "🏃": "ok" })[entry.emoji] || "";
}

// d20 puro (ou d6, nas campanhas D6) rolado pelo botão da própria ficha — só o dono dela ou o narrador
async function rollPureDie(character){
  if (!currentCampaign || diceUI.rolling) return;
  const narrator = isCurrentUserCampaignCreator(currentCampaign);
  if (!(narrator || isMineForNotify(character))) return;
  const handle = await ensureHandle();
  if (!handle || !currentCampaign) return;

  const d20 = currentCampaign.diceSystem === "d20";
  const sides = d20 ? 20 : 6;
  const final = d20 ? rollD20(null, 0, null) : { value: 1 + Math.floor(Math.random() * 6), mode: diceUI.mode };
  const shown = d20 ? final.die : final.value;
  const table = d20 ? null : (DICE_TABLES[final.mode] || DICE_TABLES[DEFAULT_MODE]);
  const entry = d20 ? null : table.entries[final.value];
  const tone = d20 ? d20Tone(final) : d6Tone(entry);

  attrMenu = null;
  diceUI.rolling = true;
  try {
    await rollOverlay({ sides, values: [shown], tone, big: shown, caption: d20 ? "d20 puro" : `${entry.emoji} ${entry.title}` });
  } catch (err) {
    console.warn("Falha na animação do dado:", err);
  }
  diceUI.rolling = false;

  attrRollResults.set(character.id, d20 ? d20ResultHtml(final) : d6ResultHtml(final));
  applyCharacterFilter();

  const who = `<b>${escapeHtml(handle)}</b> (<b>${escapeHtml(character.fullName)}</b>)`;
  if (d20) {
    logEvent("🎲", `${who} rolou ${escapeHtml(d20Message(final))}.`);
  } else {
    if (entry.emoji === "🔴") playDeathAlert();
    logEvent("🎲", `${who} rolou <b>${final.value}</b> (${escapeHtml(table.label)}) — ${entry.emoji} ${escapeHtml(entry.title)}.`);
  }
}

// rolagem de atributo clicando na ficha (só o dono da ficha ou o narrador)
async function rollAttributeFromSheet(character, attrKey, testKey, cardEl){
  if (!currentCampaign || currentCampaign.diceSystem !== "d20" || !attrKey || diceUI.rolling) return;
  const narrator = isCurrentUserCampaignCreator(currentCampaign);
  if (!(narrator || isMineForNotify(character))) return;
  const fresh = lastCharacterList.find((c) => c.id === character.id) || character;
  if (!await checkActionAllowed(fresh, true)) return;
  const handle = await ensureHandle();
  if (!handle) return;
  const insaneTest = !!currentCampaign.sanityEnabled && Math.round(fresh.sanity || 0) >= 100;
  const final = rollD20(attrKey, insaneTest ? 0 : attrValue(fresh, attrKey) + attrBonusOf(fresh, attrKey), testKey, Math.random, disadvantageFor(fresh) || fxRollFlag(fresh, "dis", [attrKey]), fxRollFlag(fresh, "adv", [attrKey]));
  let frustrationLoss = 0, becameInsane = false;
  if (isHunger(currentCampaign) && final.success === false) {
    const before = Math.max(0, Math.min(100, Math.round(fresh.sanity || 0)));
    const after = Math.min(100, before + HE.cutSanity(fresh, 5));
    frustrationLoss = after - before;
    becameInsane = after >= 100 && before < 100;
    try { await campaignsAPI.patchCharacter(currentCampaign.id, fresh.id, { sanity: after }); }
    catch (err) { console.error("Falha ao aplicar frustração do teste:", err); frustrationLoss = 0; becameInsane = false; }
  }

  attrMenu = null;
  if (cardEl) { const m = cardEl.querySelector(".attr-roll-menu"); if (m) m.remove(); }
  diceUI.rolling = true;
  const attrDef = ATTRS.find((a) => a.key === attrKey);
  const tone = d20Tone(final);
  const caption = [
    attrDef ? attrDef.label : "d20",
    final.test ? `${final.test.label} — ${final.success ? "sucesso" : "falha"}` : "",
    final.advantage ? "vantagem" : final.disadvantage ? "desvantagem" : ""
  ].filter(Boolean).join(" · ");
  try {
    await rollOverlay({
      sides: 20, values: final.rolls, keep: final.rolls.length > 1 ? final.rolls.indexOf(final.die) : null,
      tone, big: final.total, caption
    });
  } catch (err) {
    console.warn("Falha na animação do dado:", err);
  }
  diceUI.rolling = false;

  const html = d20ResultHtml(final);
  attrRollResults.set(character.id, html);
  applyCharacterFilter();
  logEvent("🎲", `<b>${escapeHtml(handle)}</b> (<b>${escapeHtml(fresh.fullName)}</b>) rolou ${escapeHtml(d20Message(final))}${frustrationLoss || final.success === false && isHunger(currentCampaign) ? ` — falha: +${frustrationLoss}% de sanidade pela frustração` : ""}.`);
  spendActionFx(fresh, { attrs: [attrKey] });   // o teste usou os efeitos que modificam esse atributo
  if (becameInsane) logEvent("🌀", `<b>${escapeHtml(fresh.fullName)}</b> perdeu o juízo e ficou <b>INSANO</b>.`);
}

// ---------- sangramento: aplica os "ticks" de 5% a cada 10 min ----------
let bleedTimer = null;
const bleedInFlight = new Set();
const bleedDenied = new Map();     // regras antigas negaram: espera 1 min antes de tentar de novo

function startBleedTimer(){
  stopBleedTimer();
  bleedTimer = setInterval(() => { checkBleedingTicks(); updateBleedCountdowns(); }, 1000);
}
function stopBleedTimer(){
  if (bleedTimer) clearInterval(bleedTimer);
  bleedTimer = null;
}

function updateBleedCountdowns(){
  const now = Date.now();
  document.querySelectorAll("[data-bleed-start]").forEach((el) => {
    const p = bleedProgress({ startedAt: Number(el.dataset.bleedStart) }, now);
    el.textContent = fmtCountdown(p.msLeft);
  });
}

async function checkBleedingTicks(){
  if (!currentCampaign || !currentCampaign.bleedingEnabled || !campaignsAPI.applyBleeding) return;
  const now = Date.now();
  for (const c of lastCharacterList) {          // qualquer aba aberta na campanha aplica o sangramento (não depende do narrador)
    if (!c.bleeding || bleedInFlight.has(c.id)) continue;
    if ((bleedDenied.get(c.id) || 0) > now) continue;
    if (!computeBleedTicks(c, now)) continue;
    bleedInFlight.add(c.id);
    try {
      const res = await campaignsAPI.applyBleeding(currentCampaign.id, c.id, now);
      if (res) {
        const name = escapeHtml(c.fullName);
        if (res.ticks > 0) logEvent("🩸", `<b>${name}</b> sangrou +${res.ticks * 5}% de dano — agora em ${res.newDamage}%.`);
        if (res.newDamage >= res.max && res.oldDamage < res.max) logEvent("☠️", `<b>${name}</b> morreu.`);
        else if (res.finished) logEvent("🩹", `O sangramento de <b>${name}</b> terminou.`);
      }
    } catch (err) {
      if (/permission|insufficient/i.test(String((err && (err.code || err.message)) || ""))) bleedDenied.set(c.id, Date.now() + 60000);
      console.error("Falha ao aplicar sangramento:", err);
    } finally {
      bleedInFlight.delete(c.id);
    }
  }
}


// ============================================================
// TESTE DE SANIDADE (narrador): teste de Carisma em várias fichas de uma vez
// ============================================================
function refreshSanityTestBtn(campaign){
  sanityTestBtn.hidden = !(campaign && campaign.sanityEnabled && isCurrentUserCampaignCreator(campaign));
}

function openSanityTest(){
  if (!currentCampaign) return;
  const d20 = currentCampaign.diceSystem === "d20";
  sanityResults.innerHTML = "";
  sanityError.textContent = "";
  sanitySubmit.disabled = false;
  sanityIntro.textContent = d20
    ? "Cada ficha escolhida rola 1d20 + Carisma contra a dificuldade. Quem falhar sofre o abalo mental definido abaixo."
    : "Esta campanha usa D6 (sem atributos): cada ficha escolhida rola 1d20 puro contra a dificuldade. Quem falhar sofre o abalo mental definido abaixo.";
  sanityList.innerHTML = lastCharacterList.map((c) => {
    const dead = (c.damage || 0) >= maxDamageOf(c);
    return `<label class="sanity-pick ${dead ? "dead" : ""}">
      <input type="checkbox" data-pick="${c.id}" ${dead ? "disabled" : "checked"}>
      <span class="sanity-pick-name">${escapeHtml(c.fullName)}${dead ? " ☠️" : ""}</span>
      <span class="sanity-pick-meta">${disadvantageFor(c) ? "⚠️ desvantagem · " : ""}${d20 ? `Carisma ${attrValue(c, "carisma")} · ` : ""}sanidade ${Math.round(c.sanity || 0)}%</span>
    </label>`;
  }).join("") || `<p class="modal-rules">nenhuma ficha nesta campanha.</p>`;
  sanityModal.classList.remove("hidden");
}
function closeSanityTest(){ sanityModal.classList.add("hidden"); }

sanityTestBtn.addEventListener("click", openSanityTest);
sanityModalClose.addEventListener("click", closeSanityTest);
sanityPickAll.addEventListener("click", () => sanityList.querySelectorAll("[data-pick]:not(:disabled)").forEach((i) => { i.checked = true; }));
sanityPickNone.addEventListener("click", () => sanityList.querySelectorAll("[data-pick]").forEach((i) => { i.checked = false; }));

sanitySubmit.addEventListener("click", async () => {
  if (!currentCampaign || !campaignsAPI.bulkPatchCharacters) return;
  const dmg = parseInt(sanityDamage.value, 10);
  if (!Number.isFinite(dmg) || dmg < 1 || dmg > 100) { sanityError.textContent = "informe um abalo mental entre 1 e 100%."; return; }
  const picked = [...sanityList.querySelectorAll("[data-pick]:checked")].map((i) => i.dataset.pick);
  if (!picked.length) { sanityError.textContent = "escolha pelo menos uma ficha."; return; }
  sanityError.textContent = "";

  const testKey = sanityDifficulty.value;
  const d20 = currentCampaign.diceSystem === "d20";
  const results = picked.map((id) => lastCharacterList.find((c) => c.id === id)).filter(Boolean).map((c) => {
    const insaneTest = !!campaign.sanityEnabled && Math.round(c.sanity || 0) >= 100;
    const r = rollD20(d20 ? "carisma" : null, d20 ? (insaneTest ? 0 : attrValue(c, "carisma")) : 0, testKey, Math.random, disadvantageFor(c));
    const before = Math.max(0, Math.min(100, Math.round(c.sanity || 0)));
    const frustration = !r.success && isHunger(currentCampaign) ? HE.cutSanity(c, 5) : 0;
    const after = r.success ? before : Math.min(100, before + dmg + frustration);
    return { c, r, before, after, frustration };
  });
  const failed = results.filter((x) => !x.r.success);
  const updates = failed.filter((x) => x.after !== x.before).map((x) => ({ characterId: x.c.id, patch: { sanity: x.after } }));

  sanitySubmit.disabled = true;
  try {
    if (updates.length) await campaignsAPI.bulkPatchCharacters(currentCampaign.id, updates);
  } catch (err) {
    console.error("Falha ao aplicar o teste de sanidade:", err);
    sanityError.textContent = describeError(err, "erro ao aplicar o abalo mental.");
    sanitySubmit.disabled = false;
    return;
  }

  const label = D20_TESTS[testKey].label;
  sanityResults.innerHTML = `
    <p class="sanity-summary">${failed.length ? `✖ falharam: <b>${failed.map((x) => escapeHtml(x.c.fullName)).join(", ")}</b> (+${dmg}% de abalo mental${isHunger(currentCampaign) ? " e +5% pela frustração" : ""})` : "✔ todos passaram no teste."}</p>
    ${results.map((x) => `
      <div class="sanity-result ${x.r.success ? "ok" : "fail"}">
        <span class="sanity-result-name">${x.r.success ? "✔" : "✖"} ${escapeHtml(x.c.fullName)}</span>
        <span class="sanity-result-calc">${escapeHtml(d20Message(x.r))}</span>
        <span class="sanity-result-effect">${x.r.success ? "sem abalo" : `sanidade ${x.before}% → ${x.after}%${x.after >= 100 && x.before < 100 ? " · INSANO 🌀" : ""}`}</span>
      </div>`).join("")}`;

  const who = escapeHtml(getCurrentHandle());
  logEvent("🌀", `<b>${who}</b> pediu um teste de ${d20 ? "Carisma" : "sanidade"} (${label}, ≥${D20_TESTS[testKey].min}) a ${results.length} ficha${results.length === 1 ? "" : "s"}: ${results.map((x) => `${escapeHtml(x.c.fullName)} ${x.r.total}${x.r.success ? "✔" : "✖"}`).join(" · ")}.`);
  if (failed.length) logEvent("🌀", `Falharam: <b>${failed.map((x) => escapeHtml(x.c.fullName)).join(", ")}</b> — +${dmg}% de abalo mental${isHunger(currentCampaign) ? " e +5% pela frustração" : ""}.`);
  failed.forEach((x) => { if (x.after >= 100 && x.before < 100) logEvent("🌀", `<b>${escapeHtml(x.c.fullName)}</b> perdeu o juízo e ficou <b>INSANO</b>.`); });
});


// Mancando ou No Chão (sistema de sangramento ativo): todos os testes da ficha saem com
// desvantagem (2d20, vale o menor) até ela voltar ao estado Normal. Devolve o nome do
// estado (motivo) ou false.
function disadvantageFor(character){
  if (!currentCampaign || !currentCampaign.bleedingEnabled) return false;
  const st = bodyState(Math.round(character.damage || 0), character);
  return (st.key === "mancando" || st.key === "chao") ? st.label : false;
}


// ------------------------------------------------------------
// sistema Percy Jackson: liga o módulo ao restante do site
// ------------------------------------------------------------
initPercy({
  campaign: () => currentCampaign,
  characters: () => lastCharacterList,
  api: campaignsAPI,
  log: (icon, text) => logEvent(icon, text),
  handle: () => getCurrentHandle(),
  isNarrator: () => !!currentCampaign && isCurrentUserCampaignCreator(currentCampaign),
  isMine: (character) => isMineForNotify(character),
  uid: () => getCurrentUid(),
  refresh: () => { applyCharacterFilter(); renderBestiaryNow(); },
  monsters: () => visibleMonsters(),
  describeError,
  disadv: (character) => disadvantageFor(character),
});

initImpostor({
  campaign: () => currentCampaign, characters: () => lastCharacterList, api: campaignsAPI, log: (i, t) => logEvent(i, t),
  isNarrator: () => !!currentCampaign && isCurrentUserCampaignCreator(currentCampaign),
  isMine: (c) => isMineForNotify(c), isPercy, refresh: () => applyCharacterFilter()
});

initBonds({
  campaign: () => currentCampaign, characters: () => lastCharacterList, api: campaignsAPI, log: (i, t) => logEvent(i, t),
  isNarrator: () => !!currentCampaign && isCurrentUserCampaignCreator(currentCampaign),
  isMine: (c) => isMineForNotify(c), isPercy

});

initHunger({
  campaign: () => currentCampaign,
  characters: () => lastCharacterList,
  api: campaignsAPI,
  log: (icon, text) => logEvent(icon, text),
  handle: () => getCurrentHandle(),
  isNarrator: () => !!currentCampaign && isCurrentUserCampaignCreator(currentCampaign),
  isMine: (character) => isMineForNotify(character),
  describeError,
  disadv: (character) => disadvantageFor(character),
});
initArena();
initEmojiIcons();             // emojis da tela viram ícones SVG (e continuam assim quando a tela muda)

initScene({
  campaign: () => currentCampaign,
  characters: () => lastCharacterList,
  api: campaignsAPI,
  isNarrator: () => !!currentCampaign && isCurrentUserCampaignCreator(currentCampaign),
  isMine: (character) => isMineForNotify(character),
  log: (icon, text) => logEvent(icon, text),
  refresh: () => { applyCharacterFilter(); renderScene(sceneHost, currentCampaign); },
});

initBestiary({
  characters: () => lastCharacterList,
  isMine: (c) => isMineForNotify(c),
  campaign: () => currentCampaign,
  api: campaignsAPI,
  uid: () => getCurrentUid(),
  isNarrator: () => !!currentCampaign && isCurrentUserCampaignCreator(currentCampaign),
  log: (icon, text) => logEvent(icon, text),
  describeError,
});


initCombat({
  campaign: () => currentCampaign,
  characters: () => lastCharacterList,
  api: campaignsAPI,
  log: (icon, text) => logEvent(icon, text),
  isNarrator: () => !!currentCampaign && isCurrentUserCampaignCreator(currentCampaign),
  isMine: (character) => isMineForNotify(character),
  maxHp: (c) => 100 + maxExtra(c),
  isDead: (c) => (c.damage || 0) >= 100 + maxExtra(c),
  classic: () => !isPercy(currentCampaign) && !isHunger(currentCampaign),
  threatsLabel: () => isHunger(currentCampaign),
});
