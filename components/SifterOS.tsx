'use client';

import React, { useEffect, useRef } from 'react';
import { saveTaskAction, saveProjectAction, savePersonAction } from '@/app/actions';
import { Task, Project, Person } from '@/app/types';
import { useClerk, useUser } from '@clerk/nextjs';

// --- Sub-components for Menu Logic ---

const DevAppleMenu = ({ userId }: { userId: string }) => {
  return (
    <div className="menu-item apple-logo" onClick={(e) => (window as any).toggleMenu('menu-apple', e.currentTarget)}>
        
        <div className="dropdown" id="menu-apple">
            <div className="dropdown-item" onClick={() => (window as any).openAboutModal()}>About Sifter 7...</div>
            <div style={{height:'1px', background:'#000', margin:'2px 0'}}></div>
            <div className="dropdown-item" style={{color:'#666', fontStyle:'italic', cursor:'default'}}>
                {userId} (Dev)
            </div>
            <div className="dropdown-item" onClick={() => window.location.reload()}>Log Out (Reload)</div>
        </div>
    </div>
  );
};

const ClerkAppleMenu = () => {
    const { signOut, openUserProfile } = useClerk();
    const { user } = useUser();
    
    const identifier = user?.primaryEmailAddress?.emailAddress || user?.username || user?.firstName || 'User';

    return (
        <div className="menu-item apple-logo" onClick={(e) => (window as any).toggleMenu('menu-apple', e.currentTarget)}>
            
            <div className="dropdown" id="menu-apple">
                <div className="dropdown-item" onClick={() => (window as any).openAboutModal()}>About Sifter 7...</div>
                <div style={{height:'1px', background:'#000', margin:'2px 0'}}></div>
                <div className="dropdown-item" style={{color:'#666', fontStyle:'italic', cursor:'default'}}>
                    {identifier}
                </div>
                <div className="dropdown-item" onClick={() => openUserProfile()}>Account Settings...</div>
                <div className="dropdown-item" onClick={() => signOut()}>Log Out</div>
            </div>
        </div>
    );
};

// --- Main Component ---

interface SifterOSProps {
  initialTasks: Task[];
  initialProjects: Project[];
  initialPeople: Person[];
  skipAuth: boolean;
  devUserId: string;
}

interface SelectOption {
    v: string;
    l: string;
}

export default function SifterOS({ initialTasks, initialProjects, initialPeople, skipAuth, devUserId }: SifterOSProps) {
  const tasksRef = useRef<Task[]>(initialTasks);
  const projectsRef = useRef<Project[]>(initialProjects);
  const peopleRef = useRef<Person[]>(initialPeople);
  
  const initRef = useRef(false);

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    // --- State Variables ---
    let tasks = tasksRef.current;
    let projects = projectsRef.current;
    let people = peopleRef.current;

    let currentStatusFilter = 'all'; 
    let currentProjectFilter = 'all'; 
    let activeManagerType: 'projects' | 'people' | null = null; 
    
    let sortState = { key: 'status', asc: true }; 
    let viewMode = 'modal'; 
    let windowStackOffset = 0;
    let highestZ = 100;

    // --- Interaction Hooks ---
    const triggerSaveTask = (t: Task) => saveTaskAction(t).catch(console.error);
    const triggerUpdateProject = (name: string, archived: boolean, oldName?: string) => saveProjectAction(name, archived, oldName).catch(console.error);
    const triggerUpdatePerson = (name: string, archived: boolean, oldName?: string) => savePersonAction(name, archived, oldName).catch(console.error);

    // --- Custom Select Logic ---
    const generateSysSelectHTML = (options: SelectOption[], selectedVal: string, extraClass: string, id?: string) => {
        const selectedObj = options.find(o => o.v === selectedVal) || options[0] || {l:'', v:''};
        const label = selectedObj.l;
        // Store options in a hidden data structure to be read when opening
        const optionsHtml = options.map(o => `<div class="sys-select-data-item" data-val="${o.v}">${o.l}</div>`).join('');
        
        return `
            <div class="sys-select ${extraClass}" ${id ? `id="${id}"` : ''} data-value="${selectedVal}">
                <div class="sys-select-trigger" onclick="window.sysSelect.open(this, event)">
                    <span class="sys-select-label">${label}</span>
                    <span class="sys-select-arrow">▼</span>
                </div>
                <div class="sys-select-data" style="display:none">${optionsHtml}</div>
            </div>
        `;
    };

    const updateSysSelectDOM = (wrapperId: string, options: SelectOption[], selectedVal: string) => {
        const wrapper = document.getElementById(wrapperId);
        if (!wrapper) return;
        const selectedObj = options.find(o => o.v === selectedVal) || options[0] || {l:'', v:''};
        wrapper.dataset.value = selectedObj.v;
        
        const triggerLabel = wrapper.querySelector('.sys-select-label');
        if (triggerLabel) triggerLabel.textContent = selectedObj.l;
        
        const dataContainer = wrapper.querySelector('.sys-select-data');
        if (dataContainer) {
            dataContainer.innerHTML = options.map(o => `<div class="sys-select-data-item" data-val="${o.v}">${o.l}</div>`).join('');
        }
    };

    (window as any).sysSelect = {
        open: (trigger: HTMLElement, e: any) => {
            // Stop propagation to prevent immediate closing via document listener
            if (e && e.stopPropagation) e.stopPropagation();
            if (e && e.nativeEvent && e.nativeEvent.stopImmediatePropagation) e.nativeEvent.stopImmediatePropagation();

            (window as any).closeAllMenus(); // Close top bar menus
            
            const wrapper = trigger.closest('.sys-select') as HTMLElement;
            const dataDiv = wrapper.querySelector('.sys-select-data');
            if(!wrapper || !dataDiv) return;

            const currentVal = wrapper.dataset.value;
            const overlay = document.getElementById('sys-select-overlay');
            if(!overlay) return;

            // Build menu
            const items = Array.from(dataDiv.children) as HTMLElement[];
            overlay.innerHTML = items.map(item => {
                const val = item.dataset.val || '';
                const txt = item.textContent || '';
                const isSelected = val === currentVal;
                // We use a temporary attribute to trace back to source wrapper
                return `<div class="sys-select-option ${isSelected ? 'selected' : ''}" 
                        onclick="window.sysSelect.pick('${val}', this)">${txt}</div>`;
            }).join('');

            // Store reference to active wrapper
            (overlay as any)._activeWrapper = wrapper;

            // Position menu
            const rect = trigger.getBoundingClientRect();
            overlay.style.display = 'flex';
            overlay.style.top = (rect.bottom + window.scrollY) + 'px';
            overlay.style.left = (rect.left + window.scrollX) + 'px';
            overlay.style.minWidth = rect.width + 'px';
            // Set z-index higher than modals (20000)
            overlay.style.zIndex = '30000';
        },
        pick: (val: string, optionEl: HTMLElement) => {
            const overlay = document.getElementById('sys-select-overlay');
            const wrapper = (overlay as any)._activeWrapper as HTMLElement;
            if(wrapper) {
                wrapper.dataset.value = val;
                const label = wrapper.querySelector('.sys-select-label');
                if(label) label.textContent = optionEl.textContent;
            }
            if(overlay) overlay.style.display = 'none';
        }
    };

    (window as any).getSysSelectValue = (wrapperIdOrEl: string | HTMLElement) => {
        const el = typeof wrapperIdOrEl === 'string' 
            ? document.getElementById(wrapperIdOrEl) 
            : wrapperIdOrEl;
        return el ? el.dataset.value : '';
    };

    // Global Click Listener for Closing Menus
    document.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        const overlay = document.getElementById('sys-select-overlay');
        
        // CRITICAL FIX: If we clicked the trigger itself, do NOT close the overlay immediately.
        // The trigger's own handler will open it.
        if (target.closest('.sys-select-trigger')) return;

        // Otherwise, if we clicked outside the overlay, close it.
        if(overlay && overlay.style.display !== 'none') {
            if(!target.closest('#sys-select-overlay')) {
                overlay.style.display = 'none';
            }
        }
    });

    // --- DOM Render Functions ---

    const closeAllMenus = () => {
      document.querySelectorAll('.menu-item').forEach(el => el.classList.remove('open'));
      const ov = document.getElementById('sys-select-overlay');
      if(ov) ov.style.display = 'none';
    };

    const renderProjectsSidebar = () => {
      const list = document.getElementById('project-filters');
      if (!list) return;
      let html = `<div class="filter-btn ${currentProjectFilter === 'all' ? 'active' : ''}" onclick="window.setProjectFilter('all')">All Projects</div>`;
      projects.filter(p => !p.archived).forEach(p => {
        const activeClass = (currentProjectFilter === p.name) ? 'active' : '';
        html += `<div class="filter-btn ${activeClass}" onclick="window.setProjectFilter('${p.name}')">${p.name}</div>`;
      });
      list.innerHTML = html;
    };

    const renderTasks = () => {
      const container = document.getElementById('task-list-container');
      const searchInput = document.getElementById('search-input') as HTMLInputElement;
      if (!container || !searchInput) return;

      const search = searchInput.value.toLowerCase();

      let filtered = tasks.filter(t => {
        const matchesSearch = t.subject.toLowerCase().includes(search) || 
                              t.project.toLowerCase().includes(search) ||
                              (t.assignee && t.assignee.toLowerCase().includes(search));
        
        if (!matchesSearch) return false;
        if (currentProjectFilter !== 'all' && t.project !== currentProjectFilter) return false;
        if (currentStatusFilter !== 'all' && t.status.toLowerCase() !== currentStatusFilter) return false;
        return true;
      });

      const statusOrder: any = { 'Open': 1, 'Resolved': 2, 'Closed': 3 };
      const priorityOrder: any = { 'High': 1, 'Normal': 2, 'Low': 3 };

      filtered.sort((a, b) => {
        let valA: any = (a as any)[sortState.key];
        let valB: any = (b as any)[sortState.key];
        valA = valA || ''; valB = valB || '';

        if (sortState.key === 'priority') {
          valA = priorityOrder[valA] || 99;
          valB = priorityOrder[valB] || 99;
        } else if (sortState.key === 'status') {
          valA = statusOrder[valA] || 99;
          valB = statusOrder[valB] || 99;
        } else {
          valA = valA.toString().toLowerCase();
          valB = valB.toString().toLowerCase();
        }

        if (valA < valB) return sortState.asc ? -1 : 1;
        if (valA > valB) return sortState.asc ? 1 : -1;
        return 0;
      });

      if (filtered.length === 0) {
        container.innerHTML = `<div class="empty-state">No items found.</div>`;
        return;
      }

      container.innerHTML = filtered.map(t => `
        <div class="task-row ${t.status === 'Resolved' || t.status === 'Closed' ? 'resolved' : ''}" onclick="window.openTask(${t.id})">
            <div style="text-align:center; padding-top:2px;">
                <span class="priority-icon p-${t.priority}" title="${t.priority}"></span>
            </div>
            <div style="font-weight: bold;">${t.subject}</div>
            <div>${t.project}</div>
            <div style="font-size:11px;">${t.assignee || '-'}</div>
            <div><span class="status-badge">${t.status}</span></div>
        </div>
      `).join('');
    };

    const renderManagerList = () => {
      const listEl = document.getElementById('manager-list');
      if (!listEl) return;
      const data = activeManagerType === 'projects' ? projects : people;
      
      listEl.innerHTML = data.map((item, index) => `
        <div class="manager-list-item ${item.archived ? 'archived' : ''}">
            <span>${item.name}</span>
            <div style="display:flex; gap:5px;">
                ${!item.archived ? `<button class="btn btn-small" onclick="window.managerRename(${index})">Rename</button>` : ''}
                <button class="btn btn-small" onclick="window.managerToggleArchive(${index})">
                    ${item.archived ? 'Unarchive' : 'Archive'}
                </button>
            </div>
        </div>
      `).join('');
    };

    const drawChart = (canvas: HTMLCanvasElement) => {
      if(!canvas) return;
      const ctx = canvas.getContext('2d');
      if(!ctx) return;
      const width = canvas.width;
      const height = canvas.height;

      let relevantTasks = tasks.filter(t => {
        if (currentProjectFilter !== 'all' && t.project !== currentProjectFilter) return false;
        if (currentStatusFilter !== 'all' && t.status.toLowerCase() !== currentStatusFilter) return false;
        return true;
      });

      let events: {time: number, change: number}[] = [];
      relevantTasks.forEach(t => {
        const created = t.createdAt || t.id;
        events.push({ time: created, change: 1 });
        if ((t.status === 'Resolved' || t.status === 'Closed') && t.closedAt) {
          events.push({ time: t.closedAt, change: -1 });
        }
      });
      events.sort((a, b) => a.time - b.time);

      let points: {time: number, count: number}[] = [];
      let count = 0;
      if (events.length > 0) points.push({ time: events[0].time - 1000, count: 0 });
      events.forEach(e => {
        count += e.change;
        points.push({ time: e.time, count: count });
      });
      points.push({ time: Date.now(), count: count });

      ctx.clearRect(0, 0, width, height);
      const pad = 30;
      const chartW = width - (pad * 2);
      const chartH = height - (pad * 2);
      const minTime = events.length ? events[0].time : Date.now();
      const maxTime = Date.now();
      const timeRange = maxTime - minTime || 1;
      const maxCount = points.reduce((max, p) => Math.max(max, p.count), 0);
      const countRange = Math.max(5, maxCount);

      const getX = (t: number) => pad + ((t - minTime) / timeRange) * chartW;
      const getY = (c: number) => height - pad - ((c / countRange) * chartH);

      ctx.beginPath();
      ctx.strokeStyle = '#eee';
      ctx.lineWidth = 1;
      for(let i=0; i<=countRange; i+= Math.ceil(countRange/5)) {
        let y = getY(i);
        ctx.moveTo(pad, y);
        ctx.lineTo(width-pad, y);
        ctx.fillStyle = '#999';
        ctx.fillText(i.toString(), 5, y + 3);
      }
      ctx.stroke();

      ctx.beginPath();
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1;
      ctx.moveTo(pad, pad);
      ctx.lineTo(pad, height - pad);
      ctx.moveTo(pad, height - pad);
      ctx.lineTo(width - pad, height - pad);
      ctx.stroke();

      if (points.length < 2) {
        ctx.fillStyle = '#666';
        ctx.fillText("Not enough data", width/2 - 30, height/2);
        return;
      }

      ctx.beginPath();
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2;
      let prevX = getX(points[0].time);
      let prevY = getY(points[0].count);
      ctx.moveTo(prevX, prevY);
      for(let i=1; i<points.length; i++) {
        let currX = getX(points[i].time);
        let currY = getY(points[i].count);
        ctx.lineTo(currX, prevY);
        ctx.lineTo(currX, currY);
        prevX = currX;
        prevY = currY;
      }
      ctx.stroke();

      ctx.fillStyle = '#000';
      const dateStr = new Date(minTime).toLocaleDateString();
      ctx.fillText(dateStr, pad, height - 10);
      ctx.fillText("Now", width - pad - 20, height - 10);
    };

    // --- Window Exports ---

    (window as any).toggleMenu = (menuId: string, btn: HTMLElement) => {
      const menu = document.getElementById(menuId);
      if(!menu) return;
      const wasOpen = btn.classList.contains('open');
      closeAllMenus();
      if(!wasOpen) btn.classList.add('open');
    };

    (window as any).closeAllMenus = closeAllMenus;

    (window as any).openAboutModal = () => {
      closeAllMenus();
      document.getElementById('about-modal')?.classList.add('open');
    };

    (window as any).closeModal = (id: string) => {
      document.getElementById(id)?.classList.remove('open');
    };

    (window as any).setViewMode = (mode: string) => {
      viewMode = mode;
      const markModal = document.getElementById('mark-modal');
      const markWindow = document.getElementById('mark-window');
      if (markModal) markModal.innerText = mode === 'modal' ? '✓' : '';
      if (markWindow) markWindow.innerText = mode === 'window' ? '✓' : '';
      if (mode === 'modal') {
        document.querySelectorAll('.task-window').forEach(el => el.remove());
        windowStackOffset = 0;
      }
    };

    (window as any).openChart = () => {
      closeAllMenus();
      const existing = document.querySelector('.chart-window');
      if(existing) {
        (window as any).bringToFront(existing);
        return;
      }
      const top = 150, left = 150;
      const winDiv = document.createElement('div');
      winDiv.className = 'window chart-window';
      winDiv.style.top = top + 'px';
      winDiv.style.left = left + 'px';
      winDiv.style.zIndex = (++highestZ).toString();
      winDiv.onmousedown = function() { (window as any).bringToFront(this); };

      winDiv.innerHTML = `
        <div class="title-bar">
            <div class="title-stripes"></div>
            <div class="close-box" onclick="this.closest('.window').remove()"></div>
            <span class="title-text">Chart (${currentProjectFilter})</span>
        </div>
        <div class="window-content" style="padding:10px; background:#fff;">
            <canvas id="burndownCanvas"></canvas>
        </div>
      `;
      document.body.appendChild(winDiv);
      setTimeout(() => {
        const canvas = winDiv.querySelector('canvas');
        if(canvas) {
           canvas.width = canvas.parentElement?.clientWidth || 500;
           canvas.height = canvas.parentElement?.clientHeight || 300;
           drawChart(canvas);
        }
      }, 0);
    };

    (window as any).bringToFront = (el: HTMLElement) => {
      highestZ++;
      el.style.zIndex = highestZ.toString();
      document.querySelectorAll('.window').forEach(w => w.classList.remove('active'));
      el.classList.add('active');
    };

    (window as any).setSort = (key: string) => {
      if (sortState.key === key) sortState.asc = !sortState.asc;
      else { sortState.key = key; sortState.asc = true; }
      renderTasks();
    };

    (window as any).setStatusFilter = (status: string) => {
      currentStatusFilter = status;
      document.querySelectorAll('#status-filters .filter-btn').forEach((b: any) => {
        b.classList.toggle('active', b.dataset.filter === status);
      });
      renderTasks();
      const chartCanvas = document.querySelector('.chart-window canvas') as HTMLCanvasElement;
      if (chartCanvas) drawChart(chartCanvas);
    };

    (window as any).setProjectFilter = (name: string) => {
      currentProjectFilter = name;
      renderProjectsSidebar();
      renderTasks();
      const chartCanvas = document.querySelector('.chart-window canvas') as HTMLCanvasElement;
      if (chartCanvas) drawChart(chartCanvas);
    };

    (window as any).openNewTask = () => {
      if (viewMode === 'modal') (window as any).openNewTaskModal();
      else (window as any).createTaskWindow(null);
    };

    (window as any).openTask = (id: number) => {
      const t = tasks.find(x => x.id === id);
      if (!t) return;
      if (viewMode === 'modal') (window as any).openEditTaskModal(t);
      else {
        const existingWindow = Array.from(document.querySelectorAll('.task-window')).find(win => {
          const idInput = win.querySelector('.task-id') as HTMLInputElement;
          return idInput && parseInt(idInput.value) === id;
        }) as HTMLElement;
        if (existingWindow) (window as any).bringToFront(existingWindow);
        else (window as any).createTaskWindow(t);
      }
    };

    const populateSysSelects = (selectedProj?: string | null, selectedAssignee?: string | null, selectedPriority?: string, selectedStatus?: string) => {
       // Projects
       let pOpts = projects.filter(p => !p.archived).map(p => ({v: p.name, l: p.name}));
       if (selectedProj && !projects.find(p => !p.archived && p.name === selectedProj)) {
         pOpts.push({v: selectedProj, l: `${selectedProj} (Archived)`});
       }
       updateSysSelectDOM('task-project-wrapper', pOpts, selectedProj || pOpts[0]?.v || '');

       // Assignee
       let aOpts = [{v:'', l:'(Unassigned)'}].concat(
           people.filter(p => !p.archived).map(p => ({v: p.name, l: p.name}))
       );
       if (selectedAssignee && !people.find(p => !p.archived && p.name === selectedAssignee)) {
         aOpts.push({v: selectedAssignee, l: `${selectedAssignee} (Archived)`});
       }
       updateSysSelectDOM('task-assignee-wrapper', aOpts, selectedAssignee || '');

       // Static
       const priOpts = [{v:'High',l:'High'}, {v:'Normal',l:'Normal'}, {v:'Low',l:'Low'}];
       updateSysSelectDOM('task-priority-wrapper', priOpts, selectedPriority || 'Normal');

       const statusOpts = [{v:'Open',l:'Open'}, {v:'Resolved',l:'Resolved'}, {v:'Closed',l:'Closed'}];
       updateSysSelectDOM('task-status-wrapper', statusOpts, selectedStatus || 'Open');
    };

    (window as any).openNewTaskModal = () => {
       populateSysSelects(currentProjectFilter !== 'all' ? currentProjectFilter : null, null, 'Normal', 'Open');

       (document.getElementById('edit-task-id') as HTMLInputElement).value = '';
       (document.getElementById('task-subject') as HTMLInputElement).value = '';
       (document.getElementById('task-desc') as HTMLTextAreaElement).value = '';
       document.getElementById('modal-title')!.innerText = 'New Issue';
       document.getElementById('task-modal')!.classList.add('open');
    };

    (window as any).openEditTaskModal = (t: Task) => {
       populateSysSelects(t.project, t.assignee, t.priority, t.status);

       (document.getElementById('edit-task-id') as HTMLInputElement).value = t.id.toString();
       (document.getElementById('task-subject') as HTMLInputElement).value = t.subject;
       (document.getElementById('task-desc') as HTMLTextAreaElement).value = t.desc || '';
       document.getElementById('modal-title')!.innerText = 'Edit Issue #' + t.id;
       document.getElementById('task-modal')!.classList.add('open');
    };

    (window as any).saveTask = () => {
       const sub = (document.getElementById('task-subject') as HTMLInputElement).value;
       if (!sub.trim()) { alert('Subject required'); return; }
       
       const idStr = (document.getElementById('edit-task-id') as HTMLInputElement).value;
       const id = idStr ? parseInt(idStr) : Date.now();
       const now = Date.now();
       const exist = tasks.find(t => t.id === id);
       
       const status = (window as any).getSysSelectValue('task-status-wrapper');
       let closedAt = exist ? exist.closedAt : null;
       if ((status === 'Resolved' || status === 'Closed') && !closedAt) closedAt = now;
       if (status === 'Open') closedAt = null;

       const newTask: Task = {
         id,
         subject: sub,
         project: (window as any).getSysSelectValue('task-project-wrapper'),
         assignee: (window as any).getSysSelectValue('task-assignee-wrapper'),
         priority: (window as any).getSysSelectValue('task-priority-wrapper'),
         status: status,
         desc: (document.getElementById('task-desc') as HTMLTextAreaElement).value,
         createdAt: exist ? exist.createdAt : now,
         closedAt
       };

       if(exist) Object.assign(exist, newTask);
       else tasks.push(newTask);
       
       triggerSaveTask(newTask);
       renderTasks();
       (window as any).closeModal('task-modal');
    };

    (window as any).openManager = (type: 'projects' | 'people') => {
      activeManagerType = type;
      closeAllMenus();
      document.getElementById('manager-title')!.innerText = type === 'projects' ? 'Manage Projects' : 'Manage People';
      (document.getElementById('manager-input') as HTMLInputElement).value = '';
      renderManagerList();
      document.getElementById('manager-modal')!.classList.add('open');
    };

    (window as any).managerAdd = () => {
      const input = document.getElementById('manager-input') as HTMLInputElement;
      const name = input.value.trim();
      if(!name) return;
      const col = activeManagerType === 'projects' ? projects : people;
      if(col.find(i => i.name.toLowerCase() === name.toLowerCase())) { alert('Exists'); return; }
      
      const isProj = activeManagerType === 'projects';
      col.push({ name, archived: false });
      col.sort((a,b) => a.name.localeCompare(b.name));
      
      if(isProj) triggerUpdateProject(name, false);
      else triggerUpdatePerson(name, false);

      input.value = '';
      renderManagerList();
      if(isProj) renderProjectsSidebar();
    };

    (window as any).managerToggleArchive = (idx: number) => {
      const isProj = activeManagerType === 'projects';
      const col = isProj ? projects : people;
      const item = col[idx];
      item.archived = !item.archived;
      
      if(isProj) triggerUpdateProject(item.name, item.archived);
      else triggerUpdatePerson(item.name, item.archived);

      renderManagerList();
      if(isProj) renderProjectsSidebar();
    };

    (window as any).managerRename = (idx: number) => {
      const isProj = activeManagerType === 'projects';
      const col = isProj ? projects : people;
      const item = col[idx];
      const newName = prompt("Rename:", item.name);
      if(newName && newName.trim() && newName !== item.name) {
        const oldName = item.name;
        item.name = newName;
        if(isProj) {
           tasks.forEach(t => { if(t.project === oldName) t.project = newName; });
           triggerUpdateProject(newName, item.archived, oldName);
        } else {
           tasks.forEach(t => { if(t.assignee === oldName) t.assignee = newName; });
           triggerUpdatePerson(newName, item.archived, oldName);
        }
        renderManagerList();
        if(isProj) {
           renderProjectsSidebar();
           renderTasks();
        }
      }
    };

    (window as any).createTaskWindow = (t: Task | null) => {
      windowStackOffset++;
      const top = 100 + (windowStackOffset * 25);
      const left = 100 + (windowStackOffset * 25);
      const isNew = !t;
      
      // Projects
      let pOpts = projects.filter(p => !p.archived).map(p => ({v: p.name, l: p.name}));
      if (t && !projects.find(p => p.name === t.project && !p.archived)) {
         pOpts.push({v: t.project, l: `${t.project} (Archived)`});
      }
      const projHtml = generateSysSelectHTML(pOpts, t ? t.project : (pOpts[0]?.v || ''), 'task-project');

      // Assignee
      let aOpts = [{v:'', l:'(Unassigned)'}].concat(
        people.filter(p => !p.archived).map(p => ({v: p.name, l: p.name}))
      );
      if (t && t.assignee && !people.find(p => p.name === t.assignee && !p.archived)) {
         aOpts.push({v: t.assignee, l: `${t.assignee} (Archived)`});
      }
      const assignHtml = generateSysSelectHTML(aOpts, t ? (t.assignee || '') : '', 'task-assignee');

      // Static
      const priOpts = [{v:'High',l:'High'}, {v:'Normal',l:'Normal'}, {v:'Low',l:'Low'}];
      const priHtml = generateSysSelectHTML(priOpts, t ? t.priority : 'Normal', 'task-priority');

      const statusOpts = [{v:'Open',l:'Open'}, {v:'Resolved',l:'Resolved'}, {v:'Closed',l:'Closed'}];
      const statHtml = generateSysSelectHTML(statusOpts, t ? t.status : 'Open', 'task-status');

      const winDiv = document.createElement('div');
      winDiv.className = 'window task-window';
      winDiv.style.top = top + 'px';
      winDiv.style.left = left + 'px';
      winDiv.style.zIndex = (++highestZ).toString();
      winDiv.onmousedown = function() { (window as any).bringToFront(this); };

      winDiv.innerHTML = `
         <div class="title-bar">
             <div class="title-stripes"></div>
             <div class="close-box" onclick="this.closest('.window').remove()"></div>
             <span class="title-text">${isNew ? 'New Issue' : 'Edit #' + t!.id}</span>
         </div>
         <div class="window-inner">
             <input type="hidden" class="task-id" value="${t ? t.id : ''}">
             <div class="form-group"><label>Subject</label><input type="text" class="task-subject" value="${t ? t.subject : ''}"></div>
             <div class="form-group"><label>Project</label>${projHtml}</div>
             <div class="form-group"><label>Assigned</label>${assignHtml}</div>
             <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
                 <div class="form-group"><label>Priority</label>${priHtml}</div>
                 <div class="form-group"><label>Status</label>${statHtml}</div>
             </div>
             <div class="form-group"><label>Desc</label><textarea class="task-desc" rows="5">${t ? (t.desc || '') : ''}</textarea></div>
             <div style="display:flex; justify-content:flex-end; margin-top:10px;">
                <button class="btn primary" onclick="window.saveTaskFromWindow(this)">Save</button>
             </div>
         </div>
      `;
      document.body.appendChild(winDiv);
    };

    (window as any).saveTaskFromWindow = (btn: HTMLElement) => {
        const win = btn.closest('.window') as HTMLElement;
        const idVal = (win.querySelector('.task-id') as HTMLInputElement).value;
        const sub = (win.querySelector('.task-subject') as HTMLInputElement).value;
        if(!sub.trim()) { alert('Subject required'); return; }

        const id = idVal ? parseInt(idVal) : Date.now();
        const exist = tasks.find(t => t.id === id);
        
        const statusWrapper = win.querySelector('.sys-select.task-status') as HTMLElement;
        const status = statusWrapper ? statusWrapper.dataset.value || 'Open' : 'Open';

        const now = Date.now();
        let closedAt = exist ? exist.closedAt : null;
        if ((status === 'Resolved' || status === 'Closed') && !closedAt) closedAt = now;
        if (status === 'Open') closedAt = null;

        const projWrapper = win.querySelector('.sys-select.task-project') as HTMLElement;
        const assignWrapper = win.querySelector('.sys-select.task-assignee') as HTMLElement;
        const priWrapper = win.querySelector('.sys-select.task-priority') as HTMLElement;

        const newTask: Task = {
            id, 
            subject: sub,
            project: projWrapper ? projWrapper.dataset.value || '' : '',
            assignee: assignWrapper ? assignWrapper.dataset.value || null : null,
            priority: priWrapper ? priWrapper.dataset.value || 'Normal' : 'Normal',
            status,
            desc: (win.querySelector('.task-desc') as HTMLTextAreaElement).value,
            createdAt: exist ? exist.createdAt : now,
            closedAt
        };

        if(exist) Object.assign(exist, newTask);
        else tasks.push(newTask);
        
        triggerSaveTask(newTask);
        renderTasks();
        win.remove();
        const chartCanvas = document.querySelector('.chart-window canvas') as HTMLCanvasElement;
        if (chartCanvas) drawChart(chartCanvas);
    };

    let isDragging = false;
    let startX = 0, startY = 0, initialLeft = 0, initialTop = 0;
    let dragTarget: HTMLElement | null = null;

    const onMouseDown = (e: MouseEvent) => {
        const titleBar = (e.target as HTMLElement).closest('.title-bar');
        if (!titleBar || (e.target as HTMLElement).closest('.close-box')) return;
        
        const win = titleBar.closest('.window') as HTMLElement;
        if (win) {
            isDragging = true;
            dragTarget = win;
            startX = e.clientX;
            startY = e.clientY;
            initialLeft = win.offsetLeft;
            initialTop = win.offsetTop;
            (window as any).bringToFront(win);
        }
    };
    const onMouseMove = (e: MouseEvent) => {
        if (!isDragging || !dragTarget) return;
        e.preventDefault();
        dragTarget.style.left = `${initialLeft + (e.clientX - startX)}px`;
        dragTarget.style.top = `${initialTop + (e.clientY - startY)}px`;
    };
    const onMouseUp = () => { isDragging = false; dragTarget = null; };

    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);

    setInterval(() => {
        const el = document.getElementById('clock');
        if(el) el.innerText = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    }, 1000);

    renderProjectsSidebar();
    renderTasks();
    (document.getElementById('search-input') as HTMLInputElement).addEventListener('keyup', renderTasks);

  }, []); // Run once on mount

  return (
    <div onClick={() => (window as any).closeAllMenus()}>
        <div id="sys-select-overlay"></div>

        <div id="menubar" onClick={(e) => e.stopPropagation()}>
            {skipAuth ? (
                <DevAppleMenu userId={devUserId} />
            ) : (
                <ClerkAppleMenu />
            )}
            
            <div className="menu-item" style={{fontWeight:'bold'}} onClick={() => (window as any).openAboutModal()}>Sifter</div>
            <div className="menu-item" onClick={(e) => (window as any).toggleMenu('menu-manage', e.currentTarget)}>
                Manage
                <div className="dropdown" id="menu-manage">
                    <div className="dropdown-item" onClick={() => (window as any).openManager('projects')}>Projects...</div>
                    <div className="dropdown-item" onClick={() => (window as any).openManager('people')}>People...</div>
                </div>
            </div>
            <div className="menu-item" onClick={(e) => (window as any).toggleMenu('menu-view', e.currentTarget)}>
                View
                <div className="dropdown" id="menu-view">
                    <div className="dropdown-item" onClick={() => (window as any).setViewMode('modal')}>Modal View <span id="mark-modal" className="checkmark">✓</span></div>
                    <div className="dropdown-item" onClick={() => (window as any).setViewMode('window')}>Window View <span id="mark-window" className="checkmark"></span></div>
                </div>
            </div>
            <div className="menu-item" onClick={(e) => (window as any).toggleMenu('menu-window', e.currentTarget)}>
                Window
                <div className="dropdown" id="menu-window">
                    <div className="dropdown-item" onClick={() => (window as any).openChart()}>Chart</div>
                </div>
            </div>
            <div className="menu-clock" id="clock">12:00 PM</div>
        </div>

        <div className="window" id="app-window" onMouseDown={(e) => (window as any).bringToFront(e.currentTarget)}>
            <div className="title-bar">
                <div className="title-stripes"></div>
                <div className="close-box" onClick={() => alert('You cannot escape Sifter.')}></div>
                <span className="title-text">Sifter 7 - Task Manager</span>
            </div>
            
            <div className="window-content">
                <div className="toolbar">
                    <button className="btn primary" onClick={() => (window as any).openNewTask()}>+ New Issue</button>
                    <div style={{flex:1}}></div>
                    <input type="text" id="search-input" placeholder="Search..." style={{width: '150px'}} />
                </div>

                <div className="main-area">
                    <div className="sidebar">
                        <div className="sidebar-header">Status</div>
                        <div id="status-filters">
                            <div className="filter-btn active" data-filter="all" onClick={() => (window as any).setStatusFilter('all')}>All Issues</div>
                            <div className="filter-btn" data-filter="open" onClick={() => (window as any).setStatusFilter('open')}>Open</div>
                            <div className="filter-btn" data-filter="resolved" onClick={() => (window as any).setStatusFilter('resolved')}>Resolved</div>
                            <div className="filter-btn" data-filter="closed" onClick={() => (window as any).setStatusFilter('closed')}>Closed</div>
                        </div>
                        
                        <div className="sidebar-sep"></div>
                        
                        <div className="sidebar-header">Projects</div>
                        <div id="project-filters">
                            {/* Populated by JS */}
                        </div>
                    </div>

                    <div className="content-pane">
                        <div className="task-list-header">
                            <div style={{textAlign:'center'}} onClick={() => (window as any).setSort('priority')}>Pri</div>
                            <div onClick={() => (window as any).setSort('subject')}>Subject</div>
                            <div onClick={() => (window as any).setSort('project')}>Project</div>
                            <div onClick={() => (window as any).setSort('assignee')}>Assignee</div>
                            <div onClick={() => (window as any).setSort('status')}>Status</div>
                        </div>
                        <div id="task-list-container">
                            {/* Tasks go here */}
                        </div>
                    </div>
                </div>
            </div>
        </div>

        {/* About Modal */}
        <div className="modal-overlay" id="about-modal">
            <div className="modal-window" style={{width: '300px', textAlign: 'center'}}>
                 <div className="title-bar" style={{cursor:'default'}}>
                    <div className="title-stripes"></div>
                    <span className="title-text">About Sifter</span>
                 </div>
                 <div className="modal-inner">
                     <div style={{padding: '20px'}}>
                         <h1 style={{marginTop:0, marginBottom: '10px'}}>Sifter 7</h1>
                         <p>Version 2.0.0 (Cloud Ed.)</p>
                         <p style={{color: '#666', fontSize: '11px'}}>© 1991-2024 System 7 Simulators Inc.</p>
                     </div>
                     <div style={{display:'flex', justifyContent:'center'}}>
                        <button className="btn primary" onClick={() => (window as any).closeModal('about-modal')}>OK</button>
                     </div>
                 </div>
            </div>
        </div>

        {/* Task Modal */}
        <div className="modal-overlay" id="task-modal">
            <div className="modal-window">
                <div className="title-bar" style={{cursor: 'default'}}>
                    <div className="title-stripes"></div>
                    <span className="title-text" id="modal-title">New Issue</span>
                </div>
                <div className="modal-inner">
                    <input type="hidden" id="edit-task-id" />
                    
                    <div className="form-group">
                        <label>Subject</label>
                        <input type="text" id="task-subject" placeholder="What needs doing?" />
                    </div>

                    <div className="form-group">
                        <label>Project</label>
                        <div id="task-project-wrapper" className="sys-select" data-value="">
                             {/* Populated by JS */}
                             <div className="sys-select-trigger" onClick={(e) => (window as any).sysSelect.open(e.currentTarget, e)}>
                                <span className="sys-select-label"></span>
                                <span className="sys-select-arrow">▼</span>
                             </div>
                             <div className="sys-select-data" style={{display:'none'}}></div>
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Assigned To</label>
                        <div id="task-assignee-wrapper" className="sys-select" data-value="">
                             <div className="sys-select-trigger" onClick={(e) => (window as any).sysSelect.open(e.currentTarget, e)}>
                                <span className="sys-select-label"></span>
                                <span className="sys-select-arrow">▼</span>
                             </div>
                             <div className="sys-select-data" style={{display:'none'}}></div>
                        </div>
                    </div>

                    <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px'}}>
                        <div className="form-group">
                            <label>Priority</label>
                            <div id="task-priority-wrapper" className="sys-select" data-value="Normal">
                                 <div className="sys-select-trigger" onClick={(e) => (window as any).sysSelect.open(e.currentTarget, e)}>
                                    <span className="sys-select-label">Normal</span>
                                    <span className="sys-select-arrow">▼</span>
                                 </div>
                                 <div className="sys-select-data" style={{display:'none'}}></div>
                            </div>
                        </div>
                        <div className="form-group">
                            <label>Status</label>
                            <div id="task-status-wrapper" className="sys-select" data-value="Open">
                                 <div className="sys-select-trigger" onClick={(e) => (window as any).sysSelect.open(e.currentTarget, e)}>
                                    <span className="sys-select-label">Open</span>
                                    <span className="sys-select-arrow">▼</span>
                                 </div>
                                 <div className="sys-select-data" style={{display:'none'}}></div>
                            </div>
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Description</label>
                        <textarea id="task-desc" rows={5} style={{resize: 'none'}}></textarea>
                    </div>

                    <div style={{display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px'}}>
                        <button className="btn" onClick={() => (window as any).closeModal('task-modal')}>Cancel</button>
                        <button className="btn primary" onClick={() => (window as any).saveTask()}>Save Issue</button>
                    </div>
                </div>
            </div>
        </div>

        {/* Manager Modal */}
        <div className="modal-overlay" id="manager-modal">
            <div className="modal-window" style={{width: '400px'}}>
                <div className="title-bar" style={{cursor: 'default'}}>
                    <div className="title-stripes"></div>
                    <span className="title-text" id="manager-title">Manage</span>
                    <div className="close-box" onClick={() => (window as any).closeModal('manager-modal')}></div>
                </div>
                <div className="modal-inner">
                    <div style={{display: 'flex', gap: '5px', marginBottom: '10px', paddingBottom: '10px', borderBottom: '1px dashed black'}}>
                        <input type="text" id="manager-input" style={{flex:1}} placeholder="New name..." />
                        <button className="btn primary" onClick={() => (window as any).managerAdd()}>Add</button>
                    </div>

                    <div id="manager-list" style={{maxHeight: '250px', overflowY: 'auto'}}>
                        {/* Items go here */}
                    </div>

                    <div style={{display: 'flex', justifyContent: 'flex-end', marginTop: '10px'}}>
                        <button className="btn" onClick={() => (window as any).closeModal('manager-modal')}>Done</button>
                    </div>
                </div>
            </div>
        </div>
    </div>
  );
}
