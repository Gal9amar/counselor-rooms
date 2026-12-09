import React, { useEffect, useState } from 'react';
import useAdmin from '../hooks/useAdmin';
import RouteError from '../components/RouteError';
import NotifyEmailCard from '../components/NotifyEmailCard';
import OpenYearCard from '../components/OpenYearCard';
import { loginAdmin, logoutAdmin } from '../services/adminAuth';
import {
  getRooms, addRoom, updateRoom, deleteRoom, reorderRooms,
  getTherapists, addTherapist, updateTherapist, deleteTherapist,
  getSchedule, updateSlot, clearSlot, updateRecurring, deleteRecurring,
  getRoomNotes, addRoomNote, deleteRoomNote,
  getBookingRequests, approveBookingRequest, rejectBookingRequest, updateBookingRequest, deleteBookingRequest,
} from '../services/api';
import { Trash2, Plus, LogIn, Pencil, Check, X, RefreshCw, CalendarDays, GripVertical, MessageSquarePlus, AlertTriangle, ListChecks, Inbox, CheckCircle2, XCircle, ChevronDown, ChevronUp } from 'lucide-react';

const DAYS_HE=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
const DAYS_SHORT=['א','ב','ג','ד','ה','ו','ש'];
const MONTHS_HE=['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];
const ALL_HOURS=[8,9,10,11,12,13,14,15,16,17,18,19,20,21,22];
const FREQ_HE={daily:'יומי',weekly:'שבועי',monthly:'חודשי',yearly:'שנתי'};

function toDateStr(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function formatDateHe(ds){const d=new Date(ds+'T00:00:00');return `יום ${DAYS_HE[d.getDay()]}, ${d.getDate()} ב${MONTHS_HE[d.getMonth()]} ${d.getFullYear()}`;}
function hLabel(h){return `${h}:00`;}

function EditableRow({item,onRename,onDelete,placeholder,dragHandleProps}){
  const [editing,setEditing]=useState(false);
  const [val,setVal]=useState(item.name);
  const [loading,setLoading]=useState(false);
  const save=async()=>{
    const t=val.trim();
    if(!t||t===item.name){setEditing(false);setVal(item.name);return;}
    setLoading(true);
    try{await onRename(item.id,t);setEditing(false);}
    catch{setVal(item.name);setEditing(false);}
    finally{setLoading(false);}
  };
  return(
    <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100 last:border-0">
      {dragHandleProps&&(
        <span {...dragHandleProps} className="text-gray-300 hover:text-gray-500 cursor-grab active:cursor-grabbing touch-none">
          <GripVertical size={16}/>
        </span>
      )}
      {editing?(
        <>
          <input autoFocus className="input flex-1 py-1.5 text-sm" value={val}
            onChange={e=>setVal(e.target.value)} placeholder={placeholder}
            onKeyDown={e=>{if(e.key==='Enter')save();if(e.key==='Escape'){setVal(item.name);setEditing(false);}}}/>
          <button onClick={save} disabled={loading} className="text-green-500 hover:text-green-600 p-1"><Check size={17}/></button>
          <button onClick={()=>{setVal(item.name);setEditing(false);}} className="text-gray-300 hover:text-gray-500 p-1"><X size={17}/></button>
        </>
      ):(
        <>
          <span className="flex-1 font-medium text-gray-700">{item.name}</span>
          <button onClick={()=>setEditing(true)} className="flex items-center gap-1 text-xs font-medium text-green-600 hover:bg-green-50 border border-green-200 rounded-lg px-2.5 py-1.5 transition-colors"><Pencil size={13}/> עריכה</button>
          <button onClick={()=>onDelete(item.id)} className="flex items-center gap-1 text-xs font-medium text-red-500 hover:bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5 transition-colors"><Trash2 size={13}/> מחיקה</button>
        </>
      )}
    </div>
  );
}

function SlotRow({slot}){
  return(
    <div className="px-4 py-2.5 border-b border-gray-100 last:border-0">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="font-medium text-gray-700">{slot.therapist.name}</span>
        <span className="text-sm text-gray-400">{hLabel(slot.startHour)}–{hLabel(slot.endHour)}</span>
      </div>
      {slot.note && (
        <p className="text-xs text-amber-600 bg-amber-50 rounded-lg px-2 py-1 mt-1 flex items-start gap-1">
          <span className="shrink-0">📝</span>{slot.note}
        </p>
      )}
    </div>
  );
}

function MonthsDropdown({filterMonths,onChange}){
  const [open,setOpen]=useState(false);
  const ref=React.useRef(null);
  useEffect(()=>{
    const handler=e=>{if(ref.current&&!ref.current.contains(e.target))setOpen(false);};
    document.addEventListener('mousedown',handler);
    return()=>document.removeEventListener('mousedown',handler);
  },[]);
  const toggle=i=>{
    const next=filterMonths.includes(i)?filterMonths.filter(m=>m!==i):[...filterMonths,i];
    if(next.length===0)return;
    onChange(next);
  };
  const label=filterMonths.length===12?'כל החודשים':
    filterMonths.length===1?MONTHS_HE[filterMonths[0]]:
    `${filterMonths.length} חודשים`;
  return(
    <div ref={ref} className="relative">
      <button type="button"
        onClick={()=>setOpen(p=>!p)}
        className={`input py-2 pr-3 pl-8 text-sm flex items-center gap-2 cursor-pointer text-right ${open?'border-green-400 ring-2 ring-green-100':''}`}
        style={{minWidth:'140px'}}>
        <span className="flex-1 text-right">{label}</span>
        <span className="text-gray-400 text-xs absolute left-2.5 top-1/2 -translate-y-1/2">{open?'▲':'▼'}</span>
      </button>
      {open&&(
        <div className="absolute top-full mt-1 right-0 z-50 bg-white border border-gray-200 rounded-xl shadow-lg p-2 min-w-[200px]">
          <div className="grid grid-cols-3 gap-1">
            {MONTHS_HE.map((name,i)=>{
              const sel=filterMonths.includes(i);
              return(
                <button key={i} type="button"
                  onClick={()=>toggle(i)}
                  className={`px-2 py-1.5 rounded-lg text-xs font-medium transition-all text-center ${
                    sel?'bg-green-500 text-white':'bg-gray-50 text-gray-600 hover:bg-green-50 hover:text-green-700'
                  }`}>{name}</button>
              );
            })}
          </div>
          <div className="flex gap-1 mt-2 pt-2 border-t border-gray-100">
            <button type="button" onClick={()=>onChange(MONTHS_HE.map((_,i)=>i))}
              className="flex-1 text-xs text-green-600 hover:bg-green-50 py-1 rounded-lg transition-colors">הכול</button>
            <button type="button" onClick={()=>onChange([new Date().getMonth()])}
              className="flex-1 text-xs text-gray-500 hover:bg-gray-50 py-1 rounded-lg transition-colors">החודש</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminPage(){
  const {isAdmin:authed,checking:authChecking}=useAdmin();
  const [password,setPassword]=useState('');
  const [authError,setAuthError]=useState('');
  const [tab,setTab]=useState(()=>{ // /admin?tab=requests (used by the notification email) opens that tab
    try{ const t=new URLSearchParams(window.location.search).get('tab'); return ['rooms','therapists','schedule','requests'].includes(t)?t:'rooms'; }catch{ return 'rooms'; }
  });
  const [rooms,setRooms]=useState([]);
  const [therapists,setTherapists]=useState([]);
  const [slots,setSlots]=useState([]);
  const _now=new Date();
  const [filterYear,setFilterYear]=useState(_now.getFullYear());
  const [filterMonths,setFilterMonths]=useState([_now.getMonth()]);
  const [filterTherapistId,setFilterTherapistId]=useState(null);
  const [newRoom,setNewRoom]=useState('');
  const [newTherapist,setNewTherapist]=useState('');
  const [error,setError]=useState('');
  const [roomNotes,setRoomNotes]=useState([]);
  const [noteModal,setNoteModal]=useState(null); // roomId | null
  const [noteForm,setNoteForm]=useState({message:'',startDate:'',endDate:'',startHour:'',endHour:'',blocksBooking:false});
  const [noteSaving,setNoteSaving]=useState(false);
  const [noteError,setNoteError]=useState('');
  const [bookingRequests,setBookingRequests]=useState([]);
  const [requestsLoading,setRequestsLoading]=useState(false);
  const [editRequest,setEditRequest]=useState(null); // {id, therapistName, roomId, date, startHour, endHour, note}
  const [editRequestErr,setEditRequestErr]=useState('');
  const [editRequestSaving,setEditRequestSaving]=useState(false);
  const [holidayModal,setHolidayModal]=useState(false);
  const [holidayForm,setHolidayForm]=useState({message:'',startDate:'',endDate:''});
  const [holidaySaving,setHolidaySaving]=useState(false);
  const [holidayError,setHolidayError]=useState('');

  const loadRequests=async()=>{
    setRequestsLoading(true);
    setRequestsError(null);
    try{
      const [r,q]=await Promise.all([
        getBookingRequests('pending'),
        getBookingRequests('queued').catch(()=>[]), // the queue list is secondary: never block the pending list
      ]);
      setBookingRequests(r);setQueuedRequests(Array.isArray(q)?q:[]);
    }
    catch(e){setRequestsError(e);}
    finally{setRequestsLoading(false);}
  };
  // after approve/reject/delete the server may promote queued requests: refresh both lists without the loading state
  const refreshRequestsQuiet=async()=>{
    try{
      const [r,q]=await Promise.all([getBookingRequests('pending'),getBookingRequests('queued').catch(()=>[])]);
      setBookingRequests(r);setQueuedRequests(Array.isArray(q)?q:[]);
    }catch{/* keep the current lists */}
  };
  const [queuedRequests,setQueuedRequests]=useState([]);
  const [showQueued,setShowQueued]=useState(false);
  const FREQ_HE={daily:'יומי',weekly:'שבועי',monthly:'חודשי'};
  const seriesText=req=>{
    if(req.bookingType==='scatter')return 'תפזורת';
    if(req.bookingType!=='recurring')return 'פגישה חד-פעמית';
    const days=req.recurFrequency==='weekly'&&req.recurDays?.length?` (${req.recurDays.map(d=>DAYS_HE[d]).join(', ')})`:'';
    const end=req.recurEndDate?`עד ${formatDateHe(toDateStr(new Date(req.recurEndDate)))}`:req.recurOccurrences?`${req.recurOccurrences} מפגשים`:'ללא הגבלה';
    return `סדרה ${FREQ_HE[req.recurFrequency]||''}${days} · ${end}`;
  };
  const BOOKING_TYPE_HE={single:'חד-פעמי',recurring:'קבוע',scatter:'תפזורת'};
  const [requestsError,setRequestsError]=useState(null);
  const [loadError,setLoadError]=useState(null);

  useEffect(()=>{if(authed){loadAll(filterYear,filterMonths);getRoomNotes().then(setRoomNotes).catch(()=>{});loadRequests();}},[authed]);

  const loadAll=async(year,months)=>{
    const y=year??filterYear;
    const ms=months??filterMonths;
    const sorted=[...ms].sort((a,b)=>a-b);
    const firstM=sorted[0];
    const lastM=sorted[sorted.length-1];
    const from=`${y}-${String(firstM+1).padStart(2,'0')}-01`;
    const lastDay=new Date(y,lastM+1,0).getDate();
    const to=`${y}-${String(lastM+1).padStart(2,'0')}-${String(lastDay).padStart(2,'0')}`;
    try{
      const [r,t,s]=await Promise.all([getRooms(),getTherapists(),getSchedule({from,to})]);
      // Filter slots to only selected months
      const filtered=s.filter(sl=>ms.includes(new Date(sl.date).getMonth()));
      setRooms(r);setTherapists(t);setSlots(filtered);setLoadError(null);
    }catch(e){setLoadError(e);}
  };

  const handleLogin=async()=>{try{await loginAdmin(password);setAuthError('');}catch{setAuthError('הסיסמה שגויה. נסו שוב.');}};
  const addR=async()=>{if(!newRoom.trim())return;try{await addRoom(newRoom.trim());setNewRoom('');setError('');setRooms(await getRooms());}catch(e){setError(e.response?.data?.error||'לא הצלחנו לבצע את הפעולה. נסו שוב.');}};

  const saveNote=async()=>{
    const {message,startDate,endDate,startHour,endHour,blocksBooking}=noteForm;
    if(!message.trim()||!startDate||!endDate){setNoteError('יש למלא הערה, תאריך התחלה ותאריך סיום');return;}
    const sh=startHour!==''?parseInt(startHour):null;
    const eh=endHour!==''?parseInt(endHour):null;
    if(sh!=null&&eh!=null&&eh<=sh){setNoteError('שעת הסיום חייבת להיות לאחר שעת ההתחלה');return;}
    setNoteSaving(true);setNoteError('');
    try{
      const n=await addRoomNote({roomId:noteModal,message:message.trim(),startDate,endDate,startHour:sh,endHour:eh,blocksBooking});
      setRoomNotes(p=>[...p,n]);
      setNoteModal(null);
    }catch(e){setNoteError(e.response?.data?.error||'לא הצלחנו לבצע את הפעולה. נסו שוב.');}
    finally{setNoteSaving(false);}
  };
  const removeNote=async(id)=>{
    try{await deleteRoomNote(id);setRoomNotes(p=>p.filter(n=>n.id!==id));}
    catch(e){setError(e.response?.data?.error||'לא הצלחנו לבצע את הפעולה. נסו שוב.');}
  };

  const saveHoliday=async()=>{
    const {message,startDate,endDate}=holidayForm;
    if(!message.trim()||!startDate||!endDate){setHolidayError('יש למלא שם החג או החופשה ותאריכים');return;}
    if(endDate<startDate){setHolidayError('תאריך הסיום חייב להיות לאחר תאריך ההתחלה');return;}
    if(rooms.length===0){setHolidayError('אין חדרים להחיל עליהם את החסימה');return;}
    setHolidaySaving(true);setHolidayError('');
    try{
      const newNotes=await Promise.all(
        rooms.map(r=>addRoomNote({roomId:r.id,message:message.trim(),startDate,endDate,startHour:null,endHour:null,blocksBooking:true}))
      );
      setRoomNotes(p=>[...p,...newNotes]);
      setHolidayModal(false);
      setHolidayForm({message:'',startDate:'',endDate:''});
    }catch(e){setHolidayError(e.response?.data?.error||'לא הצלחנו לבצע את הפעולה. נסו שוב.');}
    finally{setHolidaySaving(false);}
  };

  const removeHolidayGroup=async(message,startDate,endDate)=>{
    const toDelete=roomNotes.filter(n=>
      n.blocksBooking&&n.message===message&&
      toDateStr(new Date(n.startDate))===startDate&&
      toDateStr(new Date(n.endDate))===endDate
    );
    try{
      await Promise.all(toDelete.map(n=>deleteRoomNote(n.id)));
      const deletedIds=new Set(toDelete.map(n=>n.id));
      setRoomNotes(p=>p.filter(n=>!deletedIds.has(n.id)));
    }catch(e){setError(e.response?.data?.error||'לא הצלחנו לבצע את הפעולה. נסו שוב.');}
  };

  const renR=async(id,n)=>{try{await updateRoom(id,n);setRooms(p=>p.map(r=>r.id===id?{...r,name:n}:r));}catch(e){setError(e.response?.data?.error||'לא הצלחנו לבצע את הפעולה. נסו שוב.');throw e;}};
  const delR=async(id)=>{
    const r=rooms.find(r=>r.id===id);
    const cnt=slots.filter(s=>s.roomId===id).length;
    const msg=cnt>0
      ?`לחדר "${r?.name}" יש ${cnt} שיבוצים.\nמחיקת החדר תסיר גם את כל השיבוצים שלו.\nלהמשיך?`
      :`למחוק את "${r?.name}"?`;
    if(!confirm(msg))return;
    try{await deleteRoom(id);setRooms(rooms.filter(r=>r.id!==id));setSlots(slots.filter(s=>s.roomId!==id));}
    catch(e){setError(e.response?.data?.error||'לא הצלחנו לבצע את הפעולה. נסו שוב.');}
  };
  const addT=async()=>{if(!newTherapist.trim())return;try{await addTherapist(newTherapist.trim());setNewTherapist('');setError('');setTherapists(await getTherapists());}catch(e){setError(e.response?.data?.error||'לא הצלחנו לבצע את הפעולה. נסו שוב.');}};
  const renT=async(id,n)=>{try{await updateTherapist(id,n);setTherapists(p=>p.map(t=>t.id===id?{...t,name:n}:t));}catch(e){setError(e.response?.data?.error||'לא הצלחנו לבצע את הפעולה. נסו שוב.');throw e;}};
  const delT=async(id)=>{
    const t=therapists.find(t=>t.id===id);
    const slotRes=await getSchedule({therapistId:id,from:'2020-01-01',to:'2030-12-31'}).catch(()=>[]);
    const cnt=Array.isArray(slotRes)?slotRes.filter(s=>s.therapistId===id).length:0;
    const msg=cnt>0
      ?`למטפל "${t?.name}" יש ${cnt} שיבוצים.\nמחיקת המטפל תסיר גם את כל השיבוצים שלו.\nלהמשיך?`
      :`למחוק את "${t?.name}"?`;
    if(!confirm(msg))return;
    try{await deleteTherapist(id);setTherapists(therapists.filter(t=>t.id!==id));setSlots(slots.filter(s=>s.therapistId!==id));}
    catch(e){setError(e.response?.data?.error||'לא הצלחנו לבצע את הפעולה. נסו שוב.');}
  };
  const saveSlot=async(id,sh,eh,tid,nt,rid,dt)=>{const u=await updateSlot(id,sh,eh,tid,nt,rid,dt);setSlots(p=>p.map(s=>s.id===id?{...s,...u}:s));};

  const openEditRecurring=(rid,seriesSlots)=>{
    const first=seriesSlots[0];
    const sorted=[...seriesSlots].sort((a,b)=>new Date(a.date)-new Date(b.date));
    const rec=first.recurring||{};
    const startDate=rec.startDate?toDateStr(new Date(rec.startDate)):toDateStr(new Date(sorted[0].date));
    const endDate=rec.endDate?toDateStr(new Date(rec.endDate)):'';
    const occurrences=rec.occurrences||'';
    const endMode=rec.endDate?'date':rec.occurrences?'occurrences':'date';
    setEditRecurring({
      rid:parseInt(rid),roomId:first.roomId,therapistId:first.therapistId,
      startHour:first.startHour,endHour:first.endHour,note:first.note||'',
      startDate,frequency:rec.frequency||'weekly',
      daysOfWeek:rec.daysOfWeek||[],
      endDate,occurrences,endMode,
    });
    setEditRecurringErr('');
  };
  const saveRecurring=async()=>{
    const {rid,roomId,therapistId,startHour,endHour,note,startDate,frequency,daysOfWeek,endDate,occurrences,endMode}=editRecurring;
    if(endHour<=startHour){setEditRecurringErr('שעת הסיום חייבת להיות לאחר שעת ההתחלה');return;}
    if(frequency==='weekly'&&daysOfWeek.length===0){setEditRecurringErr('יש לבחור לפחות יום אחד');return;}
    if(endMode==='date'&&!endDate){setEditRecurringErr('יש לבחור תאריך סיום');return;}
    if(endMode==='occurrences'&&(!occurrences||parseInt(occurrences)<1)){setEditRecurringErr('יש להזין מספר מפגשים');return;}
    setEditRecurringSaving(true);setEditRecurringErr('');
    try{
      const payload={roomId,therapistId,startHour,endHour,note:note||null,startDate,frequency,daysOfWeek,
        endDate:endMode==='date'?endDate:null,
        occurrences:endMode==='occurrences'?parseInt(occurrences):null};
      const updated=await updateRecurring(rid,payload);
      setSlots(p=>[...p.filter(s=>s.recurringId!==rid),...updated]);
      setEditRecurring(null);
    }catch(e){
      const data=e.response?.data?.error;
      try{const parsed=JSON.parse(data);if(parsed.conflicts)setEditRecurringErr(`התנגשות ב-${parsed.conflicts.length} תאריכים`);}
      catch{setEditRecurringErr(data||'לא הצלחנו לשמור את השינויים. נסו שוב.');}
    }finally{setEditRecurringSaving(false);}
  };

  const handleDeleteRecurring=async(rid)=>{
    if(!confirm('למחוק את כל השיבוצים בסדרה זו?'))return;
    try{
      await deleteRecurring(parseInt(rid));
      setSlots(p=>p.filter(s=>s.recurringId!==parseInt(rid)));
    }catch(e){setError(e.response?.data?.error||'לא הצלחנו לבצע את הפעולה. נסו שוב.');}
  };

  const [dragRoomId,setDragRoomId]=useState(null);
  const [dragOverRoomId,setDragOverRoomId]=useState(null);

  const handleRoomDragEnd=async()=>{
    if(dragRoomId==null||dragOverRoomId==null||dragRoomId===dragOverRoomId){
      setDragRoomId(null);setDragOverRoomId(null);return;
    }
    const from=rooms.findIndex(r=>r.id===dragRoomId);
    const to=rooms.findIndex(r=>r.id===dragOverRoomId);
    const reordered=[...rooms];
    const [moved]=reordered.splice(from,1);
    reordered.splice(to,0,moved);
    setRooms(reordered);
    setDragRoomId(null);setDragOverRoomId(null);
    try{await reorderRooms(reordered.map(r=>r.id));}
    catch{setRooms(rooms);}
  };

  const [deleteModal,setDeleteModal]=useState(null);
  const [editRecurring,setEditRecurring]=useState(null);
  const [editRecurringErr,setEditRecurringErr]=useState('');
  const [editRecurringSaving,setEditRecurringSaving]=useState(false);
  const [manageDaysModal,setManageDaysModal]=useState(null); // {rid, series}
  const [manageDaysSelected,setManageDaysSelected]=useState(new Set());
  const [manageDaysDeleting,setManageDaysDeleting]=useState(false);

  const openManageDays=(rid,series,editRecurringSnapshot=null)=>{
    const sorted=[...series].sort((a,b)=>new Date(a.date)-new Date(b.date));
    setManageDaysModal({rid:parseInt(rid),series:sorted,editRecurringSnapshot});
    setManageDaysSelected(new Set());
  };
  const toggleDaySelect=(id)=>{
    setManageDaysSelected(prev=>{const n=new Set(prev);n.has(id)?n.delete(id):n.add(id);return n;});
  };
  const toggleSelectAll=()=>{
    if(!manageDaysModal)return;
    if(manageDaysSelected.size===manageDaysModal.series.length)
      setManageDaysSelected(new Set());
    else
      setManageDaysSelected(new Set(manageDaysModal.series.map(s=>s.id)));
  };
  const deleteSelectedDays=async()=>{
    if(!manageDaysModal||manageDaysSelected.size===0)return;
    if(manageDaysSelected.size===manageDaysModal.series.length){
      if(!confirm('למחוק את כל הסדרה?'))return;
    }
    setManageDaysDeleting(true);
    try{
      for(const id of manageDaysSelected){
        await clearSlot(id,'single');
      }
      const deletedIds=new Set(manageDaysSelected);
      setSlots(p=>p.filter(s=>!deletedIds.has(s.id)));
      setManageDaysModal(prev=>({...prev,series:prev.series.filter(s=>!deletedIds.has(s.id))}));
      setManageDaysSelected(new Set());
    }catch(e){setError(e.response?.data?.error||'לא הצלחנו לבצע את הפעולה. נסו שוב.');}
    finally{setManageDaysDeleting(false);}
  };
  const [editSlot,setEditSlot]=useState(null); // {id,roomId,date,startHour,endHour,therapistId,note}
  const [editSlotErr,setEditSlotErr]=useState('');
  const [editSlotSaving,setEditSlotSaving]=useState(false);

  const openEditSlot=(slot)=>{
    setEditSlot({id:slot.id,roomId:slot.roomId,date:toDateStr(new Date(slot.date)),startHour:slot.startHour,endHour:slot.endHour,therapistId:slot.therapistId,note:slot.note||''});
    setEditSlotErr('');
  };
  const saveEditSlot=async()=>{
    const {id,roomId,date,startHour,endHour,therapistId,note}=editSlot;
    if(endHour<=startHour){setEditSlotErr('שעת הסיום חייבת להיות לאחר שעת ההתחלה');return;}
    setEditSlotSaving(true);setEditSlotErr('');
    try{
      const updated=await updateSlot(id,startHour,endHour,therapistId,note||null,roomId,date);
      setSlots(p=>p.map(s=>s.id===id?{...s,...updated}:s));
      setEditSlot(null);
    }catch(e){setEditSlotErr(e.response?.data?.error||'לא הצלחנו לבצע את הפעולה. נסו שוב.');}
    finally{setEditSlotSaving(false);}
  };

  const [deleteSingleModal,setDeleteSingleModal]=useState(null);

  const delSlot=async(slot)=>{
    if(slot.recurringId){setDeleteModal(slot);return;}
    setDeleteSingleModal(slot);
  };
  const confirmDeleteSingle=async()=>{
    const slot=deleteSingleModal;setDeleteSingleModal(null);
    try{await clearSlot(slot.id,'single');setSlots(p=>p.filter(s=>s.id!==slot.id));}
    catch(e){setError(e.response?.data?.error||'לא הצלחנו לבצע את הפעולה. נסו שוב.');}
  };

  const confirmDelete=async(scope)=>{
    const slot=deleteModal;setDeleteModal(null);
    try{
      await clearSlot(slot.id,scope);
      if(scope==='all'){setSlots(p=>p.filter(s=>s.recurringId!==slot.recurringId));}
      else{setSlots(p=>p.filter(s=>s.id!==slot.id));}
    }catch(e){setError(e.response?.data?.error||'לא הצלחנו לבצע את הפעולה. נסו שוב.');}
  };

  // Apply therapist filter
  const visibleSlots=filterTherapistId?slots.filter(s=>s.therapistId===filterTherapistId):slots;

  // Separate recurring series from one-time slots
  const recurringMap={};
  const oneTimeSlots=[];
  visibleSlots.forEach(s=>{
    if(s.recurringId){
      if(!recurringMap[s.recurringId])recurringMap[s.recurringId]=[];
      recurringMap[s.recurringId].push(s);
    } else {
      oneTimeSlots.push(s);
    }
  });
  // Group one-time slots by room then date
  const slotsByRoom={};
  oneTimeSlots.forEach(s=>{
    const rId=s.roomId;
    if(!slotsByRoom[rId])slotsByRoom[rId]={};
    const ds=toDateStr(new Date(s.date));
    if(!slotsByRoom[rId][ds])slotsByRoom[rId][ds]=[];
    slotsByRoom[rId][ds].push(s);
  });
  // Group recurring series by room
  const recurringByRoom={};
  Object.entries(recurringMap).forEach(([rid,series])=>{
    const rId=series[0]?.roomId;
    if(!rId)return;
    if(!recurringByRoom[rId])recurringByRoom[rId]=[];
    recurringByRoom[rId].push({rid,series});
  });
  // Sort rooms numerically by name (include rooms with only recurring)
  const allRoomIds=[...new Set([...Object.keys(slotsByRoom),...Object.keys(recurringByRoom)])];
  const sortedRoomIds=allRoomIds.sort((a,b)=>{
    const ra=rooms.find(r=>r.id===parseInt(a));
    const rb=rooms.find(r=>r.id===parseInt(b));
    const na=parseInt((ra?.name||'').replace(/[^0-9]/g,''))||0;
    const nb=parseInt((rb?.name||'').replace(/[^0-9]/g,''))||0;
    return na-nb;
  });

  if(authChecking)return <div className="text-center text-gray-400 py-20">טוען...</div>;
  if(!authed)return(
    <div className="max-w-sm mx-auto mt-16 px-4 fade-up">
      <div className="card rounded-2xl p-8">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center mx-auto mb-5 shadow-lg shadow-green-200">
          <span className="text-white font-bold text-2xl">מ</span>
        </div>
        <h2 className="text-xl font-bold text-gray-800 mb-6 text-center">כניסת מנהל</h2>
        <input type="password" placeholder="סיסמה" className="input mb-3"
          value={password} onChange={e=>setPassword(e.target.value)}
          onKeyDown={e=>e.key==='Enter'&&handleLogin()}/>
        {authError&&<p className="text-red-500 text-sm mb-3">{authError}</p>}
        <button onClick={handleLogin} className="btn-primary w-full py-3 flex items-center justify-center gap-2">
          <LogIn size={18}/> כניסה
        </button>
      </div>
    </div>
  );

  const handleApproveRequest=async(req,overrides={})=>{
    try{
      const res=await approveBookingRequest(req.id,overrides);
      setBookingRequests(p=>p.filter(r=>r.id!==req.id));
      if(res.slots){setSlots(p=>[...p,...res.slots]);}
      else if(res.slot){setSlots(p=>[...p,res.slot]);}
      setEditRequest(null);
      refreshRequestsQuiet();
    }catch(e){
      const msg=e.response?.data?.error;
      let errText;
      try{
        const parsed=JSON.parse(msg);
        if(parsed.conflicts&&parsed.conflicts.length===1){
          const c=parsed.conflicts[0];
          errText=`החדר כבר תפוס על ידי ${c.therapist} (${c.startHour}:00–${c.endHour}:00) — יש לשנות שעה, תאריך או חדר`;
        }else if(parsed.conflicts){
          errText=`התנגשות ב-${parsed.conflicts.length} תאריכים — יש לשנות שעה, תאריך או חדר`;
        }
        else errText=msg||'לא הצלחנו לאשר את הבקשה. נסו שוב.';
      }catch{errText=msg||'לא הצלחנו לאשר את הבקשה. נסו שוב.';}
      if(!editRequest){openEditRequest(req);}
      setEditRequestErr(errText);
    }
  };
  const handleRejectRequest=async(id)=>{
    if(!confirm('לדחות את הבקשה?'))return;
    try{await rejectBookingRequest(id);setBookingRequests(p=>p.filter(r=>r.id!==id));refreshRequestsQuiet();}
    catch(e){setError(e.response?.data?.error||'לא הצלחנו לבצע את הפעולה. נסו שוב.');}
  };
  const handleDeleteRequest=async(id)=>{
    if(!confirm('למחוק את הבקשה לצמיתות?'))return;
    try{await deleteBookingRequest(id);setBookingRequests(p=>p.filter(r=>r.id!==id));refreshRequestsQuiet();}
    catch(e){setError(e.response?.data?.error||'לא הצלחנו לבצע את הפעולה. נסו שוב.');}
  };
  const openEditRequest=(req)=>{
    setEditRequest({
      id:req.id,
      therapistName:req.therapistName,
      roomId:req.roomId,
      date:toDateStr(new Date(req.date)),
      startHour:req.startHour,
      endHour:req.endHour,
      note:req.note||'',
      bookingType:req.bookingType,
      seriesText:seriesText(req),
      recurEndDate:req.recurEndDate?toDateStr(new Date(req.recurEndDate)):'',
      recurOccurrences:req.recurOccurrences||'',
    });
    setEditRequestErr('');
  };
  const saveEditRequest=async()=>{
    const {id,therapistName,roomId,date,startHour,endHour,note}=editRequest;
    if(endHour<=startHour){setEditRequestErr('שעת הסיום חייבת להיות לאחר שעת ההתחלה');return;}
    const rec=editRequest.bookingType==='recurring'?{recurEndDate:editRequest.recurEndDate||null,recurOccurrences:editRequest.recurEndDate?null:(parseInt(editRequest.recurOccurrences)||null)}:{};
    if(rec.recurEndDate&&rec.recurEndDate<date){setEditRequestErr('תאריך הסיום לא יכול להיות לפני תאריך ההתחלה');return;}
    setEditRequestSaving(true);setEditRequestErr('');
    try{
      const updated=await updateBookingRequest(id,{therapistName,roomId,date,startHour,endHour,note:note||null,...rec});
      setBookingRequests(p=>p.map(r=>r.id===id?{...r,...updated}:r));
      setEditRequest(null);
    }catch(e){setEditRequestErr(e.response?.data?.error||'לא הצלחנו לבצע את הפעולה. נסו שוב.');}
    finally{setEditRequestSaving(false);}
  };

  const pendingCount=bookingRequests.length;
  const tabs=[
    {id:'rooms',label:'חדרים',count:rooms.length},
    {id:'therapists',label:'מטפלים',count:therapists.length},
    {id:'schedule',label:'שיבוצים',count:slots.length},
    {id:'requests',label:'בקשות',count:pendingCount,highlight:pendingCount>0},
  ];

  return(
    <>
      {editRecurring&&(
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={()=>setEditRecurring(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6" onClick={e=>e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-800 flex items-center gap-2"><RefreshCw size={16} className="text-blue-500"/> עריכת סדרה חוזרת</h3>
              <button onClick={()=>setEditRecurring(null)} className="text-gray-300 hover:text-gray-500"><X size={18}/></button>
            </div>
            <div className="space-y-3 max-h-[70vh] overflow-y-auto">
              {/* Room + Therapist */}
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">חדר</label>
                <select className="input py-2 text-sm" value={editRecurring.roomId} onChange={e=>setEditRecurring(p=>({...p,roomId:parseInt(e.target.value)}))}>
                  {rooms.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">מטפל</label>
                <select className="input py-2 text-sm" value={editRecurring.therapistId} onChange={e=>setEditRecurring(p=>({...p,therapistId:parseInt(e.target.value)}))}>
                  {therapists.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              {/* Hours */}
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-gray-500 mb-1">שעת התחלה</label>
                  <select className="input py-2 text-sm" value={editRecurring.startHour} onChange={e=>setEditRecurring(p=>({...p,startHour:parseInt(e.target.value)}))}>
                    {ALL_HOURS.slice(0,-1).map(h=><option key={h} value={h}>{hLabel(h)}</option>)}
                  </select>
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-medium text-gray-500 mb-1">שעת סיום</label>
                  <select className="input py-2 text-sm" value={editRecurring.endHour} onChange={e=>setEditRecurring(p=>({...p,endHour:parseInt(e.target.value)}))}>
                    {ALL_HOURS.filter(h=>h>editRecurring.startHour).map(h=><option key={h} value={h}>{hLabel(h)}</option>)}
                  </select>
                </div>
              </div>
              {/* Frequency */}
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">תדירות</label>
                <div className="flex gap-1.5 flex-wrap">
                  {Object.entries(FREQ_HE).map(([k,v])=>(
                    <button key={k} type="button"
                      onClick={()=>setEditRecurring(p=>({...p,frequency:k,daysOfWeek:k==='weekly'?p.daysOfWeek:[]}))}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                        editRecurring.frequency===k?'bg-blue-500 text-white border-blue-500':'bg-white text-gray-600 border-gray-200 hover:border-blue-300'
                      }`}>{v}</button>
                  ))}
                </div>
              </div>
              {/* Days of week (only for weekly) */}
              {editRecurring.frequency==='weekly'&&(
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">ימים בשבוע</label>
                  <div className="flex gap-1.5 flex-wrap">
                    {DAYS_HE.map((d,i)=>{
                      const sel=editRecurring.daysOfWeek.includes(i);
                      return(
                        <button key={i} type="button"
                          onClick={()=>setEditRecurring(p=>({...p,daysOfWeek:sel?p.daysOfWeek.filter(x=>x!==i):[...p.daysOfWeek,i].sort()}))}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                            sel?'bg-blue-500 text-white border-blue-500':'bg-white text-gray-600 border-gray-200 hover:border-blue-300'
                          }`}>{d}</button>
                      );
                    })}
                  </div>
                </div>
              )}
              {/* Start date */}
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">תאריך התחלה</label>
                <input type="date" dir="ltr" className="input py-2 text-sm" value={editRecurring.startDate}
                  onChange={e=>setEditRecurring(p=>({...p,startDate:e.target.value}))}/>
              </div>
              {/* End mode */}
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">סיום</label>
                <div className="flex gap-1.5 mb-2">
                  <button type="button"
                    onClick={()=>setEditRecurring(p=>({...p,endMode:'date'}))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${editRecurring.endMode==='date'?'bg-blue-500 text-white border-blue-500':'bg-white text-gray-600 border-gray-200 hover:border-blue-300'}`}>
                    תאריך סיום
                  </button>
                  <button type="button"
                    onClick={()=>setEditRecurring(p=>({...p,endMode:'occurrences'}))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${editRecurring.endMode==='occurrences'?'bg-blue-500 text-white border-blue-500':'bg-white text-gray-600 border-gray-200 hover:border-blue-300'}`}>
                    מספר מפגשים
                  </button>
                </div>
                {editRecurring.endMode==='date'?(
                  <input type="date" dir="ltr" className="input py-2 text-sm" value={editRecurring.endDate}
                    onChange={e=>setEditRecurring(p=>({...p,endDate:e.target.value}))}/>
                ):(
                  <input type="number" min="1" max="500" className="input py-2 text-sm" placeholder="מספר מפגשים"
                    value={editRecurring.occurrences}
                    onChange={e=>setEditRecurring(p=>({...p,occurrences:e.target.value}))}/>
                )}
              </div>
              {/* Note */}
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">הערה</label>
                <input className="input py-2 text-sm" placeholder="הערה (לא חובה)" value={editRecurring.note}
                  onChange={e=>setEditRecurring(p=>({...p,note:e.target.value}))} maxLength={200}/>
              </div>
              {/* Manage days button */}
              <button type="button"
                onClick={()=>{
                  const series=slots.filter(s=>s.recurringId===editRecurring.rid);
                  const snapshot={...editRecurring};
                  setEditRecurring(null);
                  openManageDays(editRecurring.rid,series,snapshot);
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-blue-200 bg-blue-50 text-blue-700 text-sm font-medium hover:bg-blue-100 transition-colors">
                <ListChecks size={15}/> ניהול ימים בסדרה
              </button>
              {editRecurringErr&&<p className="text-red-500 text-xs">{editRecurringErr}</p>}
              <div className="flex gap-2 pt-1">
                <button onClick={saveRecurring} disabled={editRecurringSaving} className="btn-primary flex-1 py-2.5 text-sm">
                  {editRecurringSaving?'שומר...':'שמירת שינויים'}
                </button>
                <button onClick={()=>setEditRecurring(null)} className="btn-secondary px-4 py-2.5 text-sm">ביטול</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {manageDaysModal&&(
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={()=>{if(manageDaysModal?.editRecurringSnapshot)setEditRecurring(manageDaysModal.editRecurringSnapshot);setManageDaysModal(null);}}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md flex flex-col max-h-[85vh]" onClick={e=>e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <div>
                <h3 className="font-bold text-gray-800 flex items-center gap-2">
                  <ListChecks size={16} className="text-blue-500"/> ניהול ימים בסדרה
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">{manageDaysModal.series.length} ימים בסדרה</p>
              </div>
              <button onClick={()=>{if(manageDaysModal?.editRecurringSnapshot)setEditRecurring(manageDaysModal.editRecurringSnapshot);setManageDaysModal(null);}} className="text-gray-300 hover:text-gray-500"><X size={18}/></button>
            </div>
            {/* Toolbar */}
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-100 bg-gray-50">
              <button type="button" onClick={toggleSelectAll}
                className="flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-gray-800 transition-colors">
                <div className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${
                  manageDaysSelected.size===manageDaysModal.series.length&&manageDaysModal.series.length>0
                    ?'bg-blue-500 border-blue-500':'border-gray-300 bg-white'
                }`}>
                  {manageDaysSelected.size===manageDaysModal.series.length&&manageDaysModal.series.length>0&&
                    <Check size={10} className="text-white"/>}
                </div>
                {manageDaysSelected.size===manageDaysModal.series.length&&manageDaysModal.series.length>0?'ביטול הבחירה':'בחירת הכול'}
              </button>
              {manageDaysSelected.size>0&&(
                <button type="button" onClick={deleteSelectedDays} disabled={manageDaysDeleting}
                  className="flex items-center gap-1.5 text-xs font-medium text-red-600 hover:bg-red-50 border border-red-200 rounded-lg px-3 py-1.5 transition-colors disabled:opacity-50">
                  <Trash2 size={13}/>
                  {manageDaysDeleting?'מוחק...': `מחיקת ${manageDaysSelected.size} ${manageDaysSelected.size===1?'יום':'ימים'}`}
                </button>
              )}
            </div>
            {/* List */}
            <div className="overflow-y-auto flex-1">
              {manageDaysModal.series.length===0?(
                <p className="text-center text-gray-400 text-sm py-10">אין ימים בסדרה</p>
              ):(
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-white border-b border-gray-100">
                    <tr>
                      <th className="w-10 py-2 px-3"></th>
                      <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500">תאריך</th>
                      <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500">יום</th>
                      <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500">שעות</th>
                    </tr>
                  </thead>
                  <tbody>
                    {manageDaysModal.series.map((s,i)=>{
                      const ds=toDateStr(new Date(s.date));
                      const d=new Date(ds+'T00:00:00');
                      const isPast=new Date(ds)<new Date(toDateStr(new Date()));
                      const sel=manageDaysSelected.has(s.id);
                      return(
                        <tr key={s.id}
                          onClick={()=>toggleDaySelect(s.id)}
                          className={`border-b border-gray-50 cursor-pointer transition-colors ${
                            sel?'bg-blue-50':'hover:bg-gray-50'
                          }`}>
                          <td className="py-2.5 px-3">
                            <div className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${
                              sel?'bg-blue-500 border-blue-500':'border-gray-300 bg-white'
                            }`}>
                              {sel&&<Check size={10} className="text-white"/>}
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className={`font-medium ${isPast?'text-gray-400':'text-gray-700'}`}>
                              {d.getDate()} ב{MONTHS_HE[d.getMonth()]} {d.getFullYear()}
                            </span>
                            {isPast&&<span className="mr-1.5 text-xs text-gray-300">עבר</span>}
                          </td>
                          <td className="py-2.5 px-3 text-gray-500">{DAYS_HE[d.getDay()]}</td>
                          <td className="py-2.5 px-3 text-gray-500 tabular-nums">{hLabel(s.startHour)}–{hLabel(s.endHour)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
            {/* Footer */}
            <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
              <span className="text-xs text-gray-400">
                {manageDaysSelected.size>0?`${manageDaysSelected.size} נבחרו`:'לחצו על שורה לבחירה'}
              </span>
              <button onClick={()=>{if(manageDaysModal?.editRecurringSnapshot)setEditRecurring(manageDaysModal.editRecurringSnapshot);setManageDaysModal(null);}} className="btn-secondary px-4 py-2 text-sm">← חזרה לעריכה</button>
            </div>
          </div>
        </div>
      )}
      {editSlot&&(
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={()=>setEditSlot(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6" onClick={e=>e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-800 flex items-center gap-2"><Pencil size={16} className="text-green-500"/> עריכת שיבוץ</h3>
              <button onClick={()=>setEditSlot(null)} className="text-gray-300 hover:text-gray-500"><X size={18}/></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">תאריך</label>
                <input type="date" dir="ltr" className="input py-2 text-sm" value={editSlot.date}
                  onChange={e=>setEditSlot(p=>({...p,date:e.target.value}))}/>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">חדר</label>
                <select className="input py-2 text-sm" value={editSlot.roomId} onChange={e=>setEditSlot(p=>({...p,roomId:parseInt(e.target.value)}))}>
                  {rooms.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">מטפל</label>
                <select className="input py-2 text-sm" value={editSlot.therapistId} onChange={e=>setEditSlot(p=>({...p,therapistId:parseInt(e.target.value)}))}>
                  {therapists.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-gray-500 mb-1">שעת התחלה</label>
                  <select className="input py-2 text-sm" value={editSlot.startHour} onChange={e=>setEditSlot(p=>({...p,startHour:parseInt(e.target.value)}))}>
                    {ALL_HOURS.slice(0,-1).map(h=><option key={h} value={h}>{hLabel(h)}</option>)}
                  </select>
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-medium text-gray-500 mb-1">שעת סיום</label>
                  <select className="input py-2 text-sm" value={editSlot.endHour} onChange={e=>setEditSlot(p=>({...p,endHour:parseInt(e.target.value)}))}>
                    {ALL_HOURS.filter(h=>h>editSlot.startHour).map(h=><option key={h} value={h}>{hLabel(h)}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">הערה</label>
                <input className="input py-2 text-sm" placeholder="הערה (לא חובה)" value={editSlot.note}
                  onChange={e=>setEditSlot(p=>({...p,note:e.target.value}))} maxLength={200}/>
              </div>
              {editSlotErr&&<p className="text-red-500 text-xs">{editSlotErr}</p>}
              <div className="flex gap-2 pt-1">
                <button onClick={saveEditSlot} disabled={editSlotSaving} className="btn-primary flex-1 py-2.5 text-sm">
                  {editSlotSaving?'שומר...':'שמירת שינויים'}
                </button>
                <button onClick={()=>setEditSlot(null)} className="btn-secondary px-4 py-2.5 text-sm">ביטול</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {deleteModal&&(
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={()=>setDeleteModal(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6" onClick={e=>e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center"><Trash2 size={18} className="text-red-500"/></div>
              <h3 className="font-bold text-gray-800">מחיקת שיבוץ חוזר</h3>
            </div>
            <p className="text-sm text-gray-600 mb-4">שיבוץ זה הוא חלק מסדרה חוזרת. מה למחוק?</p>
            <div className="space-y-2">
              <button onClick={()=>confirmDelete('single')} className="w-full text-right px-4 py-3 bg-gray-50 hover:bg-gray-100 rounded-xl text-sm font-medium text-gray-700 transition-colors">מחיקת שיבוץ זה בלבד</button>
              <button onClick={()=>confirmDelete('all')} className="w-full text-right px-4 py-3 bg-red-50 hover:bg-red-100 rounded-xl text-sm font-medium text-red-600 transition-colors">מחיקת כל הסדרה ({slots.filter(s=>s.recurringId===deleteModal.recurringId).length} שיבוצים)</button>
              <button onClick={()=>setDeleteModal(null)} className="w-full text-right px-4 py-3 text-sm text-gray-400 hover:text-gray-600 transition-colors">ביטול</button>
            </div>
          </div>
        </div>
      )}
      {deleteSingleModal&&(
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={()=>setDeleteSingleModal(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6" onClick={e=>e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center"><Trash2 size={18} className="text-red-500"/></div>
              <h3 className="font-bold text-gray-800">מחיקת שיבוץ</h3>
            </div>
            <p className="text-sm text-gray-600 mb-1">
              <span className="font-medium">{deleteSingleModal.therapist?.name}</span>
              {' · '}{hLabel(deleteSingleModal.startHour)}–{hLabel(deleteSingleModal.endHour)}
            </p>
            <p className="text-sm text-gray-400 mb-5">{formatDateHe(toDateStr(new Date(deleteSingleModal.date)))}</p>
            <div className="flex gap-2">
              <button onClick={confirmDeleteSingle} className="flex-1 bg-red-500 hover:bg-red-600 text-white font-medium py-2.5 rounded-xl text-sm transition-colors">מחיקה</button>
              <button onClick={()=>setDeleteSingleModal(null)} className="btn-secondary px-4 py-2.5 text-sm">ביטול</button>
            </div>
          </div>
        </div>
      )}
      {holidayModal&&(
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={()=>setHolidayModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6" onClick={e=>e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-800 flex items-center gap-2">🗓️ הוספת חג או חופשה</h3>
              <button onClick={()=>setHolidayModal(false)} className="text-gray-300 hover:text-gray-500"><X size={18}/></button>
            </div>
            <p className="text-xs text-gray-400 mb-4">חסימה זו תחול על כל {rooms.length} החדרים בו-זמנית</p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">שם החג או החופשה</label>
                <input className="input py-2 text-sm" placeholder='למשל: "חג פסח", "חופשת קיץ"'
                  value={holidayForm.message} onChange={e=>setHolidayForm(p=>({...p,message:e.target.value}))} maxLength={200}/>
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-gray-500 mb-1">מתאריך</label>
                  <input type="date" dir="ltr" className="input py-2 text-sm"
                    value={holidayForm.startDate} onChange={e=>setHolidayForm(p=>({...p,startDate:e.target.value}))}/>
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-medium text-gray-500 mb-1">עד תאריך</label>
                  <input type="date" dir="ltr" className="input py-2 text-sm"
                    value={holidayForm.endDate} onChange={e=>setHolidayForm(p=>({...p,endDate:e.target.value}))}/>
                </div>
              </div>
              {holidayError&&<p className="text-red-500 text-xs">{holidayError}</p>}
              <div className="flex gap-2 pt-1">
                <button onClick={saveHoliday} disabled={holidaySaving} className="btn-primary flex-1 py-2.5 text-sm flex items-center justify-center gap-1.5">
                  {holidaySaving?'שומר...':'חסימת כל החדרים'}
                </button>
                <button onClick={()=>setHolidayModal(false)} className="btn-secondary px-4 py-2.5 text-sm">ביטול</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {noteModal&&(
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={()=>setNoteModal(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6" onClick={e=>e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-800 flex items-center gap-2">
                <AlertTriangle size={16} className="text-amber-500"/> הוספת הערה לחדר
              </h3>
              <button onClick={()=>setNoteModal(null)} className="text-gray-300 hover:text-gray-500"><X size={18}/></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">הערה</label>
                <input className="input py-2 text-sm" placeholder='למשל: "בתיקון עד יום ה׳"'
                  value={noteForm.message} onChange={e=>setNoteForm(p=>({...p,message:e.target.value}))} maxLength={200}/>
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-gray-500 mb-1">מתאריך</label>
                  <input type="date" dir="ltr" className="input py-2 text-sm"
                    value={noteForm.startDate} onChange={e=>setNoteForm(p=>({...p,startDate:e.target.value}))}/>
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-medium text-gray-500 mb-1">עד תאריך</label>
                  <input type="date" dir="ltr" className="input py-2 text-sm"
                    value={noteForm.endDate} onChange={e=>setNoteForm(p=>({...p,endDate:e.target.value}))}/>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">שעות (לא חובה)</label>
                <div className="flex items-center gap-2">
                  <select className="input py-2 text-sm flex-1" value={noteForm.startHour}
                    onChange={e=>setNoteForm(p=>({...p,startHour:e.target.value}))}>
                    <option value="">כל היום</option>
                    {ALL_HOURS.slice(0,-1).map(h=><option key={h} value={h}>{h}:00</option>)}
                  </select>
                  <span className="text-gray-400 text-sm shrink-0">עד</span>
                  <select className="input py-2 text-sm flex-1" value={noteForm.endHour}
                    onChange={e=>setNoteForm(p=>({...p,endHour:e.target.value}))}>
                    <option value="">כל היום</option>
                    {ALL_HOURS.filter(h=>noteForm.startHour===''||h>parseInt(noteForm.startHour)).map(h=><option key={h} value={h}>{h}:00</option>)}
                  </select>
                </div>
              </div>
              <button
                onClick={()=>setNoteForm(p=>({...p,blocksBooking:!p.blocksBooking}))}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border transition-colors ${
                  noteForm.blocksBooking
                    ?'bg-red-50 border-red-200 text-red-700'
                    :'bg-gray-50 border-gray-200 text-gray-600'
                }`}>
                <span className="text-sm font-medium">חסימת שיבוצים בתקופת ההערה</span>
                <div dir="ltr" className={`w-10 h-6 rounded-full transition-colors flex items-center px-1 ${noteForm.blocksBooking?'bg-red-500':'bg-gray-300'}`}>
                  <div className={`w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${noteForm.blocksBooking?'translate-x-4':'translate-x-0'}`}/>
                </div>
              </button>
              {noteError&&<p className="text-red-500 text-xs">{noteError}</p>}
              <div className="flex gap-2 pt-1">
                <button onClick={saveNote} disabled={noteSaving} className="btn-primary flex-1 py-2.5 text-sm">
                  {noteSaving?'שומר...':'הוספת הערה'}
                </button>
                <button onClick={()=>setNoteModal(null)} className="btn-secondary px-4 py-2.5 text-sm">ביטול</button>
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="fade-up">
      <div className="flex items-center justify-between mb-8">
        <h1 className="section-title">הגדרות מנהל</h1>
        <button onClick={logoutAdmin} className="btn-ghost text-sm px-3 py-1.5">יציאה</button>
      </div>

      <div className="flex gap-1 mb-6 bg-gray-100 rounded-xl p-1 w-fit flex-wrap">
        {tabs.map(t=>(
          <button key={t.id} onClick={()=>{setTab(t.id);setError('');if(t.id==='requests')loadRequests();}}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-all whitespace-nowrap flex items-center gap-1.5 ${tab===t.id?'bg-white shadow-sm text-gray-800':'text-gray-400 hover:text-gray-600'}`}>
            {t.label}
            {t.count>0&&<span className={`text-xs rounded-full px-1.5 py-0.5 font-semibold ${
              t.highlight?'bg-orange-500 text-white':tab===t.id?'bg-green-100 text-green-700':'bg-gray-200 text-gray-500'
            }`}>{t.count}</span>}
          </button>
        ))}
      </div>

      {error&&<div className="bg-red-50 border border-red-200 text-red-600 rounded-xl p-3 mb-4 text-sm">{error}</div>}

      {loadError&&tab!=='requests'&&<RouteError error={loadError} onRetry={()=>{setLoadError(null);loadAll(filterYear,filterMonths);}} compact/>}

      {/* Schedule filters — only shown on schedule tab */}
      {tab==='schedule'&&(
        <div className="mb-5">
          <div className="flex flex-wrap gap-2 items-center">
            {/* Year dropdown */}
            <div className="relative">
              <select
                className="input py-2 pr-3 pl-8 text-sm appearance-none cursor-pointer w-28"
                value={filterYear}
                onChange={e=>{const y=parseInt(e.target.value);setFilterYear(y);loadAll(y,filterMonths);}}>
                {[filterYear-2,filterYear-1,filterYear,filterYear+1,filterYear+2].map(y=>(
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs">▼</span>
            </div>
            {/* Months multiselect dropdown */}
            <MonthsDropdown
              filterMonths={filterMonths}
              onChange={next=>{setFilterMonths(next);loadAll(filterYear,next);}}
            />
            {/* Therapist dropdown */}
            <div className="relative">
              <select
                className="input py-2 pr-3 pl-8 text-sm appearance-none cursor-pointer"
                value={filterTherapistId??''}
                onChange={e=>setFilterTherapistId(e.target.value===''?null:parseInt(e.target.value))}>
                <option value="">כל המטפלים</option>
                {therapists.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs">▼</span>
            </div>
            <span className="text-xs text-gray-400 mr-1">
              {filterTherapistId
                ? slots.filter(s=>s.therapistId===filterTherapistId).length
                : slots.length} שיבוצים
            </span>
          </div>
        </div>
      )}

      {tab==='rooms'&&!(loadError&&rooms.length===0)&&(
        <div className="space-y-4">
          {/* Holidays section */}
          {(()=>{
            const groups={};
            roomNotes.filter(n=>n.blocksBooking).forEach(n=>{
              const sd=toDateStr(new Date(n.startDate));
              const ed=toDateStr(new Date(n.endDate));
              const key=`${n.message}|||${sd}|||${ed}`;
              if(!groups[key])groups[key]={message:n.message,startDate:sd,endDate:ed,count:0};
              groups[key].count++;
            });
            const holidays=Object.values(groups);
            return(
              <div className="card rounded-2xl overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                  <span className="font-semibold text-gray-700 text-sm flex items-center gap-1.5">🗓️ ימי חג וחופשות</span>
                  <button onClick={()=>{setHolidayModal(true);setHolidayForm({message:'',startDate:'',endDate:''});setHolidayError('');}}
                    className="flex items-center gap-1 text-xs font-medium text-red-600 hover:bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5 transition-colors">
                    <Plus size={13}/> הוספת חג או חופשה
                  </button>
                </div>
                {holidays.length===0&&<p className="text-gray-400 text-sm text-center py-4">אין חגים או חופשות מוגדרים</p>}
                {holidays.map(({message,startDate,endDate,count})=>(
                  <div key={`${message}|||${startDate}|||${endDate}`} className="flex items-center justify-between px-4 py-3 border-b border-gray-100 last:border-0">
                    <div>
                      <p className="font-medium text-gray-700 text-sm">{message}</p>
                      <p className="text-xs text-gray-400">
                        {new Date(startDate+'T00:00:00').toLocaleDateString('he-IL')} – {new Date(endDate+'T00:00:00').toLocaleDateString('he-IL')}
                        <span className="mr-2 text-red-500 font-semibold">· {count} חדרים חסומים</span>
                      </p>
                    </div>
                    <button onClick={()=>removeHolidayGroup(message,startDate,endDate)}
                      className="text-gray-300 hover:text-red-500 transition-colors p-1 shrink-0"><X size={16}/></button>
                  </div>
                ))}
              </div>
            );
          })()}
          <div className="flex gap-2">
            <input type="text" placeholder="שם חדר חדש" className="input" value={newRoom}
              onChange={e=>setNewRoom(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addR()}/>
            <button onClick={addR} className="btn-primary px-4 py-2.5 flex items-center gap-1 whitespace-nowrap"><Plus size={16}/> הוספה</button>
          </div>
          <div className="card rounded-2xl overflow-hidden">
            {rooms.length===0&&<p className="text-gray-400 text-sm text-center py-6">אין חדרים</p>}
            {rooms.map(r=>{
              const rNotes=roomNotes.filter(n=>n.roomId===r.id);
              return(
              <div key={r.id}
                draggable
                onDragStart={()=>setDragRoomId(r.id)}
                onDragOver={e=>{e.preventDefault();setDragOverRoomId(r.id);}}
                onDragEnd={handleRoomDragEnd}
                className={`transition-colors ${dragOverRoomId===r.id&&dragRoomId!==r.id?'bg-green-50':''} ${dragRoomId===r.id?'opacity-50':''}`}>
                <div className="flex items-center gap-2 border-b border-gray-100">
                  <div className="flex-1 min-w-0">
                    <EditableRow item={r} onRename={renR} onDelete={delR} placeholder="שם חדר"
                      dragHandleProps={{draggable:false,onMouseDown:e=>e.stopPropagation()}}/>
                  </div>
                  <button onClick={()=>{setNoteModal(r.id);setNoteForm({message:'',startDate:'',endDate:'',startHour:'',endHour:'',blocksBooking:false});setNoteError('');}}
                    className="flex items-center gap-1 text-xs font-medium text-amber-600 hover:bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 transition-colors ml-3 shrink-0">
                    <MessageSquarePlus size={13}/> הערה
                  </button>
                </div>
                {rNotes.length>0&&(
                  <div className="px-4 py-2 space-y-1.5 bg-amber-50 border-b border-amber-100">
                    {rNotes.map(n=>(
                      <div key={n.id} className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <p className="text-xs font-medium text-amber-800">{n.message}</p>
                            {n.blocksBooking&&<span className="text-xs bg-red-100 text-red-600 font-semibold px-1.5 py-0.5 rounded-full">חוסם שיבוצים</span>}
                          </div>
                          <p className="text-xs text-amber-600">
                            {new Date(n.startDate).toLocaleDateString('he-IL')} – {new Date(n.endDate).toLocaleDateString('he-IL')}
                            {n.startHour!=null&&n.endHour!=null&&` · ${n.startHour}:00–${n.endHour}:00`}
                          </p>
                        </div>
                        <button onClick={()=>removeNote(n.id)} className="text-amber-400 hover:text-red-500 transition-colors shrink-0 p-0.5"><X size={14}/></button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              );
            })}
          </div>
        </div>
      )}

      {tab==='therapists'&&!(loadError&&rooms.length===0)&&(
        <div className="space-y-4">
          <div className="flex gap-2">
            <input type="text" placeholder="שם מטפל חדש" className="input" value={newTherapist}
              onChange={e=>setNewTherapist(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addT()}/>
            <button onClick={addT} className="btn-primary px-4 py-2.5 flex items-center gap-1 whitespace-nowrap"><Plus size={16}/> הוספה</button>
          </div>
          <div className="card rounded-2xl overflow-hidden">
            {therapists.length===0&&<p className="text-gray-400 text-sm text-center py-6">אין מטפלים</p>}
            {therapists.map(t=><EditableRow key={t.id} item={t} onRename={renT} onDelete={delT} placeholder="שם מטפל"/>)}
          </div>
        </div>
      )}

      {tab==='schedule'&&!(loadError&&rooms.length===0)&&(
        <div className="space-y-6">

          {sortedRoomIds.length>0&&(
            <div>
              <h2 className="text-sm font-semibold text-gray-500 mb-3 flex items-center gap-1.5"><CalendarDays size={14}/> שיבוצים חד-פעמיים</h2>
              <div className="space-y-3">
                {sortedRoomIds.map(rId=>{
                  const room=rooms.find(r=>r.id===parseInt(rId));
                  const sortedDates=Object.keys(slotsByRoom[rId]||{}).sort();
                  return(
                  <div key={rId} className="card rounded-2xl overflow-hidden">
                    {/* Room header */}
                    <div className="px-4 py-2.5 border-b border-gray-100 bg-gray-800">
                      <span className="font-bold text-white text-sm">{room?.name||'חדר לא ידוע'}</span>
                    </div>
                    {/* Recurring series for this room */}
                    {(recurringByRoom[rId]||[]).map(({rid,series})=>{
                      const first=series[0];
                      const sorted=[...series].sort((a,b)=>new Date(a.date)-new Date(b.date));
                      const firstDate=toDateStr(new Date(sorted[0].date));
                      const lastDate=toDateStr(new Date(sorted[sorted.length-1].date));
                      const days=first.recurring?.daysOfWeek||[];
                      const freq=first.recurring?.frequency;
                      return(
                        <div key={rid} className="border-b border-blue-100 bg-blue-50">
                          {/* Date header row */}
                          <div className="px-4 py-2 border-b border-blue-100 flex items-center justify-between">
                            <span className="font-bold text-blue-700 text-sm flex items-center gap-1.5">
                              <RefreshCw size={12} className="shrink-0"/>
                              {firstDate} → {lastDate}
                            </span>
                            <div className="flex gap-1.5 shrink-0">
                              <button onClick={()=>openEditRecurring(rid,series)} className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:bg-blue-100 border border-blue-200 rounded-lg px-2.5 py-1.5 transition-colors"><Pencil size={13}/> עריכה</button>
                              <button onClick={()=>handleDeleteRecurring(rid)} className="flex items-center gap-1 text-xs font-medium text-red-500 hover:bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5 transition-colors"><Trash2 size={13}/> מחיקה</button>
                            </div>
                          </div>
                          {/* Details row */}
                          <div className="px-4 py-2.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-medium text-gray-700">{first.therapist.name}</span>
                              <span className="text-sm text-gray-400">{hLabel(first.startHour)}–{hLabel(first.endHour)}</span>
                              <span className="text-xs text-blue-600 font-semibold bg-blue-100 px-2 py-0.5 rounded-full">{FREQ_HE[freq]||freq}</span>
                              {days.length>0&&<span className="text-xs text-blue-500 bg-blue-100 px-2 py-0.5 rounded-full">{days.map(d=>DAYS_SHORT[d]).join(' ')}</span>}
                            </div>
                            {first.note&&(
                              <p className="text-xs text-amber-600 bg-amber-50 rounded-lg px-2 py-1 mt-1.5 flex items-start gap-1">
                                <span className="shrink-0">📝</span>{first.note}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    {sortedDates.map(ds=>{
                      const daySlots=slotsByRoom[rId][ds].sort((a,b)=>a.startHour-b.startHour);
                      return(
                      <div key={ds}>
                        {daySlots.map((s,i)=>(
                          <div key={s.id}>
                            <div className="px-4 py-2 border-b border-gray-100 bg-green-50 flex items-center justify-between">
                              <span className="font-semibold text-green-700 text-sm">{formatDateHe(ds)}</span>
                              <div className="flex gap-1.5 shrink-0">
                                <button onClick={()=>openEditSlot(s)} className="flex items-center gap-1 text-xs font-medium text-green-600 hover:bg-green-100 border border-green-200 rounded-lg px-2.5 py-1.5 transition-colors"><Pencil size={13}/> עריכה</button>
                                <button onClick={()=>delSlot(s)} className="flex items-center gap-1 text-xs font-medium text-red-500 hover:bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5 transition-colors"><Trash2 size={13}/> מחיקה</button>
                              </div>
                            </div>
                            <SlotRow slot={s}/>
                          </div>
                        ))}
                      </div>
                      );
                    })}
                  </div>
                  );
                })}
              </div>
            </div>
          )}

          {Object.keys(recurringMap).length===0&&sortedRoomIds.length===0&&(
            <p className="text-gray-400 text-sm text-center py-10">אין שיבוצים</p>
          )}
        </div>
      )}

      {tab==='requests'&&(
        <div className="space-y-3">
          <OpenYearCard/>
          <NotifyEmailCard/>
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-500">{requestsLoading?'טוען...':requestsError?'':bookingRequests.length===0?'אין בקשות ממתינות':`${bookingRequests.length} בקשות ממתינות לאישור`}</p>
            <button onClick={loadRequests} className="btn-ghost text-xs px-3 py-1.5 flex items-center gap-1.5"><RefreshCw size={13}/> רענון</button>
          </div>
          {requestsError&&!requestsLoading&&<RouteError error={requestsError} onRetry={loadRequests} compact/>}
          {bookingRequests.length===0&&!requestsLoading&&!requestsError&&(
            <div className="card rounded-2xl p-10 text-center">
              <Inbox size={36} className="text-gray-300 mx-auto mb-3"/>
              <p className="text-gray-400 text-sm">אין בקשות שיבוץ ממתינות</p>
            </div>
          )}
          {bookingRequests.map(req=>{
            const ds=toDateStr(new Date(req.date));
            return(
              <div key={req.id} className="card rounded-2xl overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-100 bg-orange-50 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-gray-800">{req.therapistName}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{formatDateHe(ds)} · {hLabel(req.startHour)}–{hLabel(req.endHour)}</p>
                    <p className={`text-xs mt-1 font-semibold ${req.bookingType==='recurring'?'text-blue-600':'text-gray-500'}`}>{seriesText(req)}</p>
                  </div>
                  <span className="text-xs bg-orange-100 text-orange-700 font-semibold px-2.5 py-1 rounded-full">{req.room?.name||'חדר לא ידוע'}</span>
                </div>
                {req.note&&(
                  <div className="px-4 py-2 bg-amber-50 border-b border-amber-100 text-xs text-amber-700 flex items-start gap-1.5">
                    <span className="shrink-0">📝</span>{req.note}
                  </div>
                )}
                <div className="px-4 py-2.5 flex items-center gap-2 flex-wrap">
                  <button
                    onClick={()=>handleApproveRequest(req)}
                    className="flex items-center gap-1.5 text-xs font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg px-3 py-2 transition-colors">
                    <CheckCircle2 size={14}/> אישור שיבוץ
                  </button>
                  <button
                    onClick={()=>openEditRequest(req)}
                    className="flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 transition-colors">
                    <Pencil size={13}/> עריכה ואישור
                  </button>
                  <button
                    onClick={()=>handleRejectRequest(req.id)}
                    className="flex items-center gap-1.5 text-xs font-medium text-red-500 hover:bg-red-50 border border-red-200 rounded-lg px-3 py-2 transition-colors">
                    <XCircle size={14}/> דחייה
                  </button>
                  <button
                    onClick={()=>handleDeleteRequest(req.id)}
                    className="flex items-center gap-1.5 text-xs font-medium text-gray-400 hover:text-red-500 hover:bg-red-50 border border-gray-200 rounded-lg px-3 py-2 transition-colors mr-auto">
                    <Trash2 size={13}/> מחיקה
                  </button>
                </div>
                <div className="px-4 py-1.5 border-t border-gray-50 text-xs text-gray-300">
                  התקבלה: {new Date(req.createdAt).toLocaleString('he-IL')}
                </div>
              </div>
            );
          })}
          {queuedRequests.length>0&&(
            <div className="card rounded-2xl p-4 space-y-3">
              <p className="font-bold text-gray-700 text-sm">בתור ({queuedRequests.length})</p>
              <p className="text-xs text-gray-500">הבקשות בתור יועברו להמתנה אוטומטית ככל שתטפלו בבקשות הממתינות.</p>
              <button onClick={()=>setShowQueued(v=>!v)} aria-expanded={showQueued}
                className="btn-ghost text-xs px-3 py-2 min-h-[44px] flex items-center gap-1.5">
                {showQueued?<ChevronUp size={14}/>:<ChevronDown size={14}/>} הצגת הבקשות בתור
              </button>
              {showQueued&&queuedRequests.map(req=>(
                <div key={req.id} className="rounded-xl border border-gray-100 px-3 py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-800 text-sm">{req.therapistName}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{formatDateHe(toDateStr(new Date(req.date)))} · {hLabel(req.startHour)}–{hLabel(req.endHour)} · {BOOKING_TYPE_HE[req.bookingType]||'חד-פעמי'}</p>
                  </div>
                  <span className="text-xs bg-gray-100 text-gray-600 font-semibold px-2.5 py-1 rounded-full shrink-0">{req.room?.name||'חדר לא ידוע'}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      </div>

      {/* Edit Request Modal */}
      {editRequest&&(
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={()=>setEditRequest(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6" onClick={e=>e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-800 flex items-center gap-2"><Pencil size={16} className="text-blue-500"/> עריכת בקשת שיבוץ</h3>
              <button onClick={()=>setEditRequest(null)} className="text-gray-300 hover:text-gray-500"><X size={18}/></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">שם המבקש</label>
                <input className="input py-2 text-sm" value={editRequest.therapistName}
                  onChange={e=>setEditRequest(p=>({...p,therapistName:e.target.value}))}/>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">חדר</label>
                <select className="input py-2 text-sm" value={editRequest.roomId}
                  onChange={e=>setEditRequest(p=>({...p,roomId:parseInt(e.target.value)}))}>
                  {rooms.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">תאריך</label>
                <input type="date" dir="ltr" className="input py-2 text-sm" value={editRequest.date}
                  onChange={e=>setEditRequest(p=>({...p,date:e.target.value}))}/>
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-gray-500 mb-1">שעת התחלה</label>
                  <select className="input py-2 text-sm" value={editRequest.startHour}
                    onChange={e=>setEditRequest(p=>({...p,startHour:parseInt(e.target.value)}))}>
                    {ALL_HOURS.slice(0,-1).map(h=><option key={h} value={h}>{hLabel(h)}</option>)}
                  </select>
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-medium text-gray-500 mb-1">שעת סיום</label>
                  <select className="input py-2 text-sm" value={editRequest.endHour}
                    onChange={e=>setEditRequest(p=>({...p,endHour:parseInt(e.target.value)}))}>
                    {ALL_HOURS.filter(h=>h>editRequest.startHour).map(h=><option key={h} value={h}>{hLabel(h)}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">הערה</label>
                <input className="input py-2 text-sm" placeholder="הערה (לא חובה)" value={editRequest.note}
                  onChange={e=>setEditRequest(p=>({...p,note:e.target.value}))} maxLength={200}/>
              </div>
              {editRequest.bookingType==='recurring'&&(
                <div className="rounded-xl bg-blue-50 border border-blue-100 p-3 space-y-2">
                  <p className="text-xs font-semibold text-blue-700">{editRequest.seriesText}</p>
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <label className="block text-xs font-medium text-gray-500 mb-1">תאריך סיום הסדרה</label>
                      <input type="date" dir="ltr" className="input py-2 text-sm" value={editRequest.recurEndDate} min={editRequest.date}
                        onChange={e=>setEditRequest(p=>({...p,recurEndDate:e.target.value}))}/>
                    </div>
                    <div className="w-24">
                      <label className="block text-xs font-medium text-gray-500 mb-1">או מפגשים</label>
                      <input type="number" min="1" max="365" className="input py-2 text-sm" value={editRequest.recurOccurrences} disabled={!!editRequest.recurEndDate}
                        onChange={e=>setEditRequest(p=>({...p,recurOccurrences:e.target.value}))}/>
                    </div>
                  </div>
                </div>
              )}
              {editRequestErr&&<p className="text-red-500 text-xs">{editRequestErr}</p>}
              <div className="flex gap-2 pt-1">
                <button
                  onClick={()=>handleApproveRequest(editRequest,{
                    therapistName:editRequest.therapistName,
                    roomId:editRequest.roomId,
                    date:editRequest.date,
                    startHour:editRequest.startHour,
                    endHour:editRequest.endHour,
                    note:editRequest.note||null,
                    ...(editRequest.bookingType==='recurring'?{recurEndDate:editRequest.recurEndDate||null,recurOccurrences:editRequest.recurEndDate?null:(parseInt(editRequest.recurOccurrences)||null)}:{}),
                  })}
                  disabled={editRequestSaving}
                  className="btn-primary flex-1 py-2.5 text-sm flex items-center justify-center gap-1.5">
                  <CheckCircle2 size={15}/> {editRequestSaving?'מאשר...':'אישור שיבוץ'}
                </button>
                <button
                  onClick={saveEditRequest}
                  disabled={editRequestSaving}
                  className="btn-secondary px-4 py-2.5 text-sm">
                  שמירה בלבד
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
