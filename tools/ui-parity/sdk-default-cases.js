/**
 * [INPUT]: 固定SDK官方默认约定、真实renderer、相同本地只读bridge与浏览器输入。
 * [OUTPUT]: 组件默认焦点/搜索/队列、双平台底边实测与业务接线验收；更新说明用原始页面标记独立挂载，覆盖四语、长文滚动、关闭回焦、文本安全、缺说明及安装单次；真实SDK核Windows 2.8.2禁用期同步与成功后清空，不把旧自绘交互当SDK预期。
 * [POS]: 当前SDK默认组件合同；legacy cases.js仅供历史对照。
 * [PROTOCOL]: 变更时更新此头部，然后检查CLAUDE.md。
 */
const assert = require('node:assert/strict');
const cases = [
  ['sdk-footer-geometry', async d => {
    for (const [scenario, inset] of [['nativeOfficialDefaultEnglish', 0], ['nativeWindows282', 10]]) {
      for (const [width, height] of [[400,504], [401,505], [600,700]]) {
        await d.page.setViewportSize({width: width + 2 * inset, height: height + 2 * inset});
        await d.fresh(scenario);
        const {surface, status, message, links, icons} = await d.page.evaluate(() => {
          const bounds = e => e.getBoundingClientRect().toJSON();
          const rect = selector => bounds(document.querySelector(selector));
          return {surface:rect('.window-surface'), status:rect('#statusPanel'),
            message:rect('#supportFooterMessage'), links:rect('#supportFooterLinks'),
            icons:Array.from(document.querySelectorAll('.support-footer-icon'), bounds)};
        });
        const label = [scenario, width, height].join('/');
        assert.deepEqual([surface.left, surface.top, surface.width, surface.height], [inset,inset,width,height], label);
        assert.deepEqual([message.top - status.bottom, surface.bottom - message.bottom], [10,10], label);
        assert.equal(message.height, 20, label);
        assert.equal(links.left - message.right, 12, label);
        assert.equal(icons.length, 3);
        for (const icon of icons) {
          assert.deepEqual([icon.top - status.bottom, surface.bottom - icon.bottom], [12,12], label);
          assert.ok(icon.left >= links.left && icon.right <= links.right, label);
        }
        await d.capture('footer-' + scenario + '-' + width);
      }
    }
  }],
  ['sdk-selection', async d => {
    await d.fresh();
    assert.equal(await d.page.locator('#languageSelect').inputValue(), '');
    assert.equal(await d.page.locator('#applyButton').isDisabled(), true);
    await d.capture('empty');
    await d.focus('#languageSelectTrigger');await d.key('Space');
    assert.equal(await d.page.locator('#languageSelectRoot').evaluate(e=>e.open), true);
    assert.equal(await d.page.evaluate(()=>document.activeElement.getAttribute('role')), 'option');
    await d.capture('open');await d.key('ArrowDown');await d.key('Enter');
    assert.equal(await d.page.locator('#languageSelect').inputValue(), 'zh-Hant');
    assert.equal(await d.page.locator('#languageSelectRoot').evaluate(e=>e.value), 'zh-Hant');
    assert.equal(await d.page.locator('#languageSelectValue').textContent(), '繁體中文');
    assert.equal(await d.page.locator('#applyButton').isDisabled(), false);
    assert.equal(await d.page.evaluate(()=>document.activeElement.id), 'languageSelectTrigger');
    await d.capture('selected');
    await d.key('Space');await d.key('Escape');assert.equal(await d.page.locator('#languageSelectRoot').evaluate(e=>e.open),false);
  }],
  ['sdk-select-pointer', async d => {
    await d.fresh();
    const p = await d.point('#languageSelectTrigger');await d.page.mouse.move(p.x,p.y);await d.page.mouse.down();await d.tick(40);
    assert.equal(await d.page.locator('#languageSelectRoot').evaluate(e=>e.open),true);
    const geometry = await d.page.evaluate(()=>{
      const trigger=document.querySelector('#languageSelectTrigger').getBoundingClientRect();
      const popup=document.querySelector('#languageSelectPopup').getBoundingClientRect();
      const placeholder=document.querySelector('#languageSelectPopupPlaceholder').getBoundingClientRect();
      return {triggerY:trigger.y,popupY:popup.y,triggerCenter:trigger.y+trigger.height/2,placeholderCenter:placeholder.y+placeholder.height/2};
    });
    assert.equal(geometry.popupY,geometry.triggerY);assert.equal(geometry.placeholderCenter,geometry.triggerCenter);
    assert.equal(await d.page.locator('#languageSelectPopupPlaceholder').textContent(),await d.page.locator('#languageSelectValue').textContent());
    await d.capture('first-press');await d.page.mouse.up();await d.tick(100);
    assert.equal(await d.page.locator('#languageSelect').inputValue(),'');
    assert.equal(await d.page.locator('#applyButton').isDisabled(),true);await d.capture('release-keeps-empty');
    await d.key('Escape');await d.page.mouse.move(p.x,p.y);await d.page.mouse.down();await d.tick(100);
    const row=await d.page.locator('.select-item[value="zh-Hant"]').boundingBox();
    await d.page.mouse.move(row.x+row.width/2,row.y+row.height/2,{steps:5});await d.tick(100);await d.page.mouse.up();await d.tick(100);
    assert.equal(await d.page.locator('#languageSelect').inputValue(),'zh-Hant');
    assert.deepEqual((await d.state()).calls,[]);await d.capture('drag-select');
    await d.click('#languageSelectTrigger');
    const alignment=await d.page.evaluate(()=>{
      const t=document.querySelector('#languageSelectTrigger').getBoundingClientRect();
      const item=document.querySelector('.select-item[value="zh-Hant"]').getBoundingClientRect();
      return [t.y+t.height/2,item.y+item.height/2];
    });
    assert.equal(alignment[0],alignment[1]);await d.capture('selected-aligned');
    await d.click('#applyButton');assert.equal(await d.page.locator('#languageSelectRoot').evaluate(e=>e.open),false);
    assert.deepEqual((await d.state()).calls,[]);
  }],
  ['sdk-typeahead', async d => {
    await d.fresh('clean');
    await d.page.evaluate(()=>languageSelectControl.setOptions([{value:'a',label:'Alpha'},{value:'b',label:'Beta',disabled:true},{value:'c',label:'Charlie'}]));
    await d.focus('#languageSelectTrigger');await d.key('c');
    assert.equal(await d.page.locator('#languageSelect').inputValue(),'c');
    assert.equal(await d.page.locator('#languageSelectRoot').evaluate(e=>e.open),false);
    await d.key('Space');await d.key('Home');await d.key('ArrowDown');await d.key('Enter');
    assert.equal(await d.page.locator('#languageSelect').inputValue(),'c');
    await d.capture('typeahead-and-disabled');
  }],
  ['sdk-dialog', async d => {
    await d.fresh('nativeOwnedHans');await d.focus('#restoreButton');await d.key('Enter');
    assert.equal(await d.page.locator('#confirmationDialog').evaluate(e=>e.open),true);
    assert.equal(await d.page.evaluate(()=>document.activeElement.id),'modalSecondaryButton');
    await d.capture('cancel-first');await d.key('Escape');await d.tick(300);
    assert.equal(await d.page.locator('#confirmationDialog').evaluate(e=>e.open),false);
    assert.deepEqual((await d.state()).calls,[]);
    await d.click('#restoreButton');await d.click('#modalSecondaryButton');await d.tick(300);
    assert.equal(await d.page.locator('#confirmationDialog').evaluate(e=>e.open),false);
    assert.deepEqual((await d.state()).calls,[]);
    await d.click('#restoreButton');await d.click('#modalPrimaryButton');await d.tick(7000);
    assert.deepEqual((await d.state()).calls.filter(c=>c[0]==='applyLanguage'),[['applyLanguage','en']]);
    await d.capture('restore-completed');
  }],
  ['sdk-business', async d => {
    await d.fresh();await d.choose('zh-Hant');await d.click('#applyButton');await d.tick(7000);
    assert.deepEqual((await d.state()).calls.filter(c=>c[0]==='applyLanguage'),[['applyLanguage','zh-Hant']]);
    assert.equal((await d.state()).activity.state,'completed');await d.capture('switch-completed');
    await d.fresh('error');await d.tick(7000);
    assert.equal((await d.state()).activity.state,'error');await d.capture('failure-kept');
  }],
  ['sdk-disabled-sync', async d => {
    await d.fresh('nativeWindows282');await d.choose('zh-Hant');
    await d.page.evaluate(()=>setBusy(true));
    await d.page.evaluate(()=>languageSelectControl.setValue(''));
    assert.equal(await d.page.locator('#languageSelect').inputValue(),'');
    assert.ok(!(await d.page.locator('#languageSelectRoot').evaluate(e=>e.value)));
    assert.equal(await d.page.locator('#languageSelectRoot').evaluate(e=>e.disabled),true);
    assert.equal(await d.page.locator('#languageSelectTrigger').isDisabled(),true);
    await d.page.evaluate(()=>languageSelectControl.setValue('ja_JP'));
    assert.equal(await d.page.locator('#languageSelect').inputValue(),'ja_JP');
    assert.equal(await d.page.locator('#languageSelectRoot').evaluate(e=>e.value),'ja_JP');
    await d.page.evaluate(()=>languageSelectControl.setOptions([{value:'en',label:'English'}]));
    assert.equal(await d.page.locator('#languageSelect').inputValue(),'');
    assert.ok(!(await d.page.locator('#languageSelectRoot').evaluate(e=>e.value)));
    assert.equal(await d.page.locator('#languageSelectRoot').evaluate(e=>e.disabled),true);
    assert.equal(await d.page.locator('#languageSelectTrigger').isDisabled(),true);
    assert.equal(await d.page.locator('#languageSelectRoot').evaluate(e=>e.api.setValue('en')),false);
    assert.deepEqual((await d.state()).calls,[]);await d.capture('disabled-data-sync');
  }],
  ['sdk-switch-value-reset', async d => {
    await d.fresh('nativeWindows282');
    assert.equal(await d.page.locator('html').getAttribute('data-platform'),'windows');
    assert.ok((await d.page.locator('#appVersion').textContent()).includes('2.8.2'));
    const expected=[];
    for(const language of ['zh-Hans','zh-Hant','ja_JP']) {
      await d.choose(language);await d.click('#applyButton');
      assert.equal(await d.page.locator('#languageSelectRoot').evaluate(e=>e.disabled),true);
      await d.tick(7000);expected.push(['applyLanguage',language]);
      assert.deepEqual((await d.state()).calls.filter(c=>c[0]==='applyLanguage'),expected);
      assert.equal((await d.state()).activity.state,'completed');
      assert.equal(await d.page.locator('#languageSelect').inputValue(),'');
      assert.ok(!(await d.page.locator('#languageSelectRoot').evaluate(e=>e.value)));
      assert.equal(await d.page.locator('#languageSelectValue').textContent(),await d.page.locator('#languageSelectPopupPlaceholder').textContent());
      assert.equal(await d.page.locator('#applyButton').isDisabled(),true);
      assert.equal(await d.page.locator('#languageSelectRoot').evaluate(e=>e.disabled),false);
      await d.click('#languageSelectTrigger');
      assert.equal(await d.page.locator('.select-item[value="'+language+'"]').getAttribute('aria-disabled'),'true');
      await d.key('Escape');await d.capture('reset-after-'+language);
    }
  }],
  ['sdk-busy-closes-select', async d => {
    await d.fresh('nativeWindows282');await d.choose('zh-Hant');await d.click('#languageSelectTrigger');
    assert.equal(await d.page.locator('#languageSelectRoot').evaluate(e=>e.open),true);
    await d.page.evaluate(()=>setBusy(true));await d.tick(300);
    assert.equal(await d.page.locator('#languageSelectRoot').evaluate(e=>e.open),false);
    assert.equal(await d.page.locator('#languageSelectPopup').isVisible(),false);
    assert.equal(await d.page.locator('#languageSelectTrigger').isDisabled(),true);
    await d.page.locator('#languageSelectRoot').evaluate(e=>e.api.open());
    assert.equal(await d.page.locator('#languageSelectRoot').evaluate(e=>e.open),false);
    await d.page.evaluate(()=>setBusy(false));await d.click('#languageSelectTrigger');
    assert.equal(await d.page.locator('#languageSelectRoot').evaluate(e=>e.open),true);
    assert.equal(await d.page.locator('#languageSelect').inputValue(),'zh-Hant');
    assert.deepEqual((await d.state()).calls,[]);await d.key('Escape');await d.capture('busy-popup-closed');
  }],
  ['sdk-tooltip', async d => {
    await d.fresh('windowsClean','&preview=update');await d.hover('#updateButton');await d.tick(1000);
    assert.equal(await d.page.locator('#updateTooltip').evaluate(e=>e.hasAttribute('data-open')),true);
    assert.equal(await d.page.locator('#updateTooltip').getAttribute('role'),'tooltip');await d.capture('hover');
    await d.focus('#updateButton');await d.key('Escape');
    assert.equal(await d.page.locator('#updateTooltip').evaluate(e=>e.hasAttribute('data-open')),false);
  }],
  ['sdk-toast', async d => {
    await d.fresh();await d.toast([{title:'One',type:'loading'},{title:'Two',type:'loading'},{title:'Three',description:'Details',type:'loading'}]);
    assert.equal(await d.page.locator('ui-toast-region[role="region"]').getAttribute('aria-keyshortcuts'),'F6');
    assert.equal(await d.page.locator('.toast[data-front] .toast-title').textContent(),'Three');
    await d.focus('#languageSelectTrigger');await d.key('F6');
    assert.equal(await d.page.evaluate(()=>document.activeElement.closest('.toast')?.querySelector('.toast-title').textContent),'Three');
    await d.key('F6');assert.equal(await d.page.evaluate(()=>document.activeElement.id),'languageSelectTrigger');
    await d.key('F6');await d.key('Tab');
    if (d.page.context().browser().browserType().name() === 'webkit') {
      // macOS WebKit skips native buttons with default keyboard access; SDK preserves that policy.
      assert.equal(await d.page.evaluate(()=>document.activeElement.closest('.toast')?.querySelector('.toast-title').textContent),'Two');
      await d.key('Shift+Tab');
    } else assert.equal(await d.page.evaluate(()=>document.activeElement.classList.contains('toast-close')),true);
    await d.capture('keyboard');await d.key('Escape');await d.tick(700);
    assert.equal(await d.page.locator('.toast').count(),2);
    assert.equal(await d.page.evaluate(()=>document.activeElement.closest('.toast')?.querySelector('.toast-title').textContent),'Two');
    await d.click('.toast[data-front] .toast-close');await d.tick(700);
    assert.equal(await d.page.locator('.toast').count(),1);
  }],
  ['sdk-toast-queue', async d => {
    await d.fresh();await d.toast([{title:'One',type:'loading'},{title:'Two',type:'loading'},{title:'Three',type:'loading'},{title:'Four',type:'loading'}]);
    assert.equal(await d.page.locator('.toast:not([hidden]):not([inert])').count(),3);
    const first=await d.page.locator('.toast[data-front] .toast-title').textContent();assert.equal(first,'Four');
    await d.focus('#languageSelectTrigger');await d.key('F6');await d.key('Escape');await d.tick(700);
    assert.equal(await d.page.locator('.toast:not([hidden]):not([inert])').count(),3);
    assert.ok((await d.page.locator('.toast-title').allTextContents()).includes('One'));
    await d.capture('queued-not-discarded');
  }],
  ['sdk-log', async d => {
    await d.fresh();await d.rows();
    await d.hover('#statusViewport');await d.page.mouse.wheel(0,-2000);await d.page.waitForTimeout(100);await d.tick(200);
    const before=await d.page.locator('#statusViewport').evaluate(e=>e.scrollTop);
    assert.ok(await d.page.locator('#statusViewport').evaluate(e=>e.scrollTop<e.scrollHeight-e.clientHeight));
    await d.page.evaluate(()=>operationLog.upsert({id:'held',title:'Held while reading',state:'completed',urgent:true}));await d.tick(200);
    assert.equal(await d.page.locator('#statusViewport').evaluate(e=>e.scrollTop),before);await d.capture('reading-position');
    await d.page.locator('#statusViewport').evaluate(e=>{e.scrollTop=e.scrollHeight;e.dispatchEvent(new Event('scroll'));});await d.tick(100);
    await d.page.evaluate(()=>operationLog.upsert({id:'follow',title:'Follow latest',state:'completed',urgent:true}));await d.tick(250);
    assert.equal(await d.page.locator('#statusViewport').evaluate(e=>e.scrollHeight-e.clientHeight-e.scrollTop),0);await d.capture('follow-resumed');
  }],
  ['sdk-links-about', async d => {
    await d.fresh();await d.click('#supportGithubLink');await d.click('#supportTwitterLink');await d.click('#supportXiaohongshuLink');
    assert.deepEqual((await d.state()).calls,[['openProjectLink','repository'],['openProjectLink','twitter'],['openProjectLink','xiaohongshu']]);await d.capture('footer');
    await d.fresh('clean','',true);await d.click('#aboutRepositoryLink');
    assert.deepEqual((await d.state()).calls,[['openProjectLink','repository']]);await d.capture('about');
  }],
  ['sdk-update', async d => {
    await d.fresh('updateAvailable');await d.click('#updateButton');await d.tick(200);await d.click('#updateDialogInstall');await d.tick(5000);
    assert.ok(await d.page.locator('ui-progress[role="progressbar"]').count());
    assert.equal(await d.page.locator('ui-progress').first().getAttribute('aria-valuenow'),'100');await d.capture('download-progress');
  }],
  ['sdk-update-dialog', async d => {
    await d.useRealTime();await d.fresh('updateAvailable');
    const watchCloseCompletion=async()=>d.page.evaluate(()=>{
      const dialog=document.querySelector('#updateDialog');
      window.__sdkUpdateDialogCloseCompleted=false;
      const onComplete=event=>{
        if(event.detail.value!==false)return;
        window.__sdkUpdateDialogCloseCompleted=true;
        dialog.removeEventListener('openchangecomplete',onComplete);
      };
      dialog.addEventListener('openchangecomplete',onComplete);
    });
    const assertClosedWithoutTriggerFocus=async()=>{
      await d.tick(200);
      const state=await d.page.evaluate(()=>{
        const dialog=document.querySelector('#updateDialog');
        const content=dialog.querySelector('ui-dialog-content');
        return {open:dialog.open,hidden:content.hidden,popoverOpen:content.matches(':popover-open'),
          closeComplete:window.__sdkUpdateDialogCloseCompleted,isBody:document.activeElement===document.body,
        activeLocalName:document.activeElement.localName,activeId:document.activeElement.id,
        finalFocus:content.getAttribute('final-focus'),
        bodyTabIndex:document.body.getAttribute('tabindex'),focusVisible:document.body.matches(':focus-visible'),
          outline:getComputedStyle(document.body).outlineStyle};
      });
      assert.equal(state.closeComplete,true,JSON.stringify(state));
      assert.equal(state.open,false,JSON.stringify(state));
      assert.equal(state.hidden,true,JSON.stringify(state));
      assert.equal(state.popoverOpen,false,JSON.stringify(state));
      assert.equal(state.isBody,true,JSON.stringify(state));
      assert.equal(state.outline,'none',`body focus-visible=${state.focusVisible}`);
      assert.notEqual(await d.page.evaluate(()=>document.activeElement.id),'updateButton');
    };
    const copy=await d.page.evaluate(()=>{
      const locale=new URL(location.href).searchParams.get('locale')||'en';
      const source=UI_TEXT[locale]||UI_TEXT.en;
      return {title:source.updateNotesTitle,later:source.updateLater,install:source.installUpdate,close:source.close,
        empty:source.updateNotesEmpty,tooltipVersion:source.updateTooltipVersion.replace('{version}','0.7.1')};
    });
    const tooltipGeometry=()=>d.page.evaluate(()=>{
      const button=document.querySelector('#updateButton').getBoundingClientRect();
      const tooltip=document.querySelector('#updateTooltip');
      const arrow=tooltip.querySelector('.tooltip-arrow').getBoundingClientRect();
      const buttonCenter=button.left+button.width/2,arrowCenter=arrow.left+arrow.width/2;
      return {side:tooltip.getAttribute('data-side'),buttonCenter,arrowCenter,error:arrowCenter-buttonCenter};
    });
    await d.hover('#updateButton');await d.tick(1000);
    assert.equal(await d.page.locator('#updateTooltipText').textContent(),copy.tooltipVersion);
    assert.equal(await d.page.locator('#updateTooltip').evaluate(e=>e.hasAttribute('data-open')),true);
    const bottomTooltip=await tooltipGeometry();
    assert.equal(bottomTooltip.side,'bottom',JSON.stringify(bottomTooltip));
    assert.ok(Math.abs(bottomTooltip.error)<=1,`bottom tooltip arrow should center on its trigger: ${JSON.stringify(bottomTooltip)}`);
    await d.page.mouse.move(0,0);await d.tick(1000);
    await d.page.evaluate(()=>{
      const button=document.querySelector('#updateButton');
      button.style.position='fixed';button.style.left='50%';button.style.top='480px';button.style.transform='translateX(-50%)';
    });
    await d.hover('#updateButton');await d.tick(1000);
    const topTooltip=await tooltipGeometry();
    assert.equal(topTooltip.side,'top',`tooltip should flip above a trigger near the viewport bottom: ${JSON.stringify(topTooltip)}`);
    assert.ok(Math.abs(topTooltip.error)<=1,`top tooltip arrow should center on its trigger: ${JSON.stringify(topTooltip)}`);
    await d.page.mouse.move(0,0);await d.tick(1000);
    await d.page.evaluate(()=>{
      const button=document.querySelector('#updateButton');
      button.style.removeProperty('position');button.style.removeProperty('left');
      button.style.removeProperty('top');button.style.removeProperty('transform');
    });
    await d.focus('#updateButton');await d.key('Enter');await d.tick(250);
    assert.equal(await d.page.locator('#updateDialog').evaluate(e=>e.open),true);
    const initialFocus=await d.page.evaluate(()=>({localName:document.activeElement.localName,
      outline:getComputedStyle(document.activeElement).outlineStyle}));
    assert.deepEqual(initialFocus,{localName:'ui-dialog-content',outline:'none'});
    assert.equal(await d.page.locator('#updateDialogTitle').textContent(),copy.title);
    assert.equal(await d.page.locator('#updateDialogLater').textContent(),copy.later);
    assert.equal(await d.page.locator('#updateDialogInstall').textContent(),copy.install);
    assert.equal(await d.page.locator('#updateDialogClose').getAttribute('aria-label'),copy.close);
    assert.equal(await d.page.locator('#updateDialogDate').getAttribute('datetime'),'2026-11-16T08:00:00Z');
    assert.equal(await d.page.locator('#updateDialogDate').isVisible(),true);
    assert.ok((await d.page.locator('#updateDialogNotes').textContent()).includes('升级前查看'));
    await d.capture('release-notes-fixture');
    // WebKit keeps macOS default keyboard access, which skips native buttons unless the system enables full keyboard access.
    if(d.page.context().browser().browserType().name()==='chromium'){
      for(const expected of ['updateDialogClose','updateDialogLater','updateDialogInstall']){
        await d.key('Tab');assert.equal(await d.page.evaluate(()=>document.activeElement.id),expected);
      }
    }
    await watchCloseCompletion();
    await d.key('Escape');
    await assertClosedWithoutTriggerFocus();
    assert.equal(await d.page.locator('ui-progress').count(),0);
    await d.click('#updateButton');await d.tick(250);
    assert.equal(await d.page.locator('#updateDialog').evaluate(e=>e.open),true);
    await watchCloseCompletion();
    await d.key('Escape');
    await assertClosedWithoutTriggerFocus();

    // A live clone copies the SDK's transient tabindex=-1 from short notes as an author override.
    const fixture=await d.page.request.get(d.page.url());
    assert.ok(fixture.ok());
    await d.page.evaluate(html=>{
      const original=document.querySelector('#updateDialog');
      const template=new DOMParser().parseFromString(html,'text/html').querySelector('#updateDialog');
      const root=document.importNode(template,true);
      original.remove();document.body.append(root);
      const locale=new URL(location.href).searchParams.get('locale')||'en';
      const source=UI_TEXT[locale]||UI_TEXT.en;
      const text=(key,params={})=>(source[key]??UI_TEXT.en[key]??key).replace(/\{(\w+)\}/g,(_,name)=>String(params[name]??''));
      window.__sdkUpdateInstallCalls=[];
      window.__sdkUpdateDialog=createUpdateDialog({root,text,icons:window.cavalryIcons,
        onInstall:update=>window.__sdkUpdateInstallCalls.push(update.version)});
    },await fixture.text());
    await d.page.evaluate(()=>window.__sdkUpdateDialog.show({currentVersion:'0.7.0',version:'0.7.1',notes:'Close with Escape.',pubDate:null,available:true}));
    await d.tick(300);await watchCloseCompletion();await d.key('Escape');
    await assertClosedWithoutTriggerFocus();
    assert.deepEqual(await d.page.evaluate(()=>window.__sdkUpdateInstallCalls),[]);
    const longNotes=Array.from({length:32},(_,index)=>`### Section ${index+1}\n- Stable update detail ${index+1}: review the change before continuing.`).join('\n\n')+
      '\n\n<script>window.__sdkUpdateNotesExecuted = true</script>\n<img src=x onerror="window.__sdkUpdateNotesExecuted = true">';
    const longUpdate={currentVersion:'0.7.0',version:'0.7.2',notes:longNotes,pubDate:'2026-11-16T08:00:00Z',available:true};
    await d.page.evaluate(update=>window.__sdkUpdateDialog.show(update),longUpdate);await d.tick(300);
    await d.page.waitForTimeout(150);await d.tick(100);await d.page.waitForTimeout(100);
    assert.equal(await d.page.locator('#updateDialogVersion').textContent(),'0.7.2');
    assert.equal(await d.page.locator('#updateDialog').evaluate(e=>e.open),true);
    assert.equal(await d.page.locator('#updateDialogNotes h3').count(),32);
    assert.equal(await d.page.locator('#updateDialogNotes script, #updateDialogNotes img').count(),0);
    assert.ok((await d.page.locator('#updateDialogNotes').textContent()).includes('<script>window.__sdkUpdateNotesExecuted = true</script>'));
    assert.equal(await d.page.evaluate(()=>window.__sdkUpdateNotesExecuted),undefined);
    const layout=await d.page.evaluate(()=>{
      const bounds=selector=>{const {top,bottom}=document.querySelector(selector).getBoundingClientRect();return {top,bottom};};
      const header=bounds('.update-dialog-header'),scroll=bounds('#updateDialogScroll'),footer=bounds('.update-dialog-actions');
      const viewport=document.querySelector('#updateDialogScroll ui-scroll-area-viewport');
      return {header,scroll,footer,viewportHeight:viewport.clientHeight,scrollHeight:viewport.scrollHeight,scrollTop:viewport.scrollTop,
        windowHeight:innerHeight,role:viewport.getAttribute('role'),label:viewport.getAttribute('aria-label')};
    });
    assert.ok(layout.scrollHeight>layout.viewportHeight);
    assert.equal(layout.role,'region');assert.equal(layout.label,copy.title);
    assert.ok(layout.header.top>=0&&layout.header.bottom<layout.scroll.top);
    assert.ok(layout.scroll.bottom<layout.footer.top&&layout.footer.bottom<=layout.windowHeight);
    const tabStops=[];
    for(let attempt=0;attempt<6;attempt++){
      await d.key('Tab');
      const stop=await d.page.evaluate(()=>document.activeElement.id||document.activeElement.localName);
      tabStops.push(stop);
      if(stop==='ui-scroll-area-viewport')break;
    }
    const tabViewport=await d.page.locator('#updateDialogScroll ui-scroll-area-viewport').evaluate(e=>({tabIndex:e.tabIndex,
      tabIndexAttribute:e.getAttribute('tabindex'),role:e.getAttribute('role'),overflow:e.hasAttribute('data-overflow-y'),
      start:e.hasAttribute('data-at-start'),end:e.hasAttribute('data-at-end'),focusableChildren:e.querySelectorAll('a,button,input,textarea,select,[tabindex]:not([tabindex="-1"])').length}));
    assert.ok(tabStops.includes('ui-scroll-area-viewport'),`Tab should reach the overflowing notes viewport: ${JSON.stringify({tabStops,tabViewport})}`);
    if(d.page.context().browser().browserType().name()==='chromium')
      assert.ok(tabStops.includes('updateDialogClose'),`Tab should reach the close control: ${tabStops.join(', ')}`);
    const readFade=()=>d.page.evaluate(()=>{
      const area=document.querySelector('#updateDialogScroll');
      const viewport=area.querySelector('ui-scroll-area-viewport');
      const rootStyle=getComputedStyle(area),style=getComputedStyle(viewport);
      const mask=style.maskImage&&style.maskImage!=='none'?style.maskImage:style.webkitMaskImage;
      return {rootStart:rootStyle.getPropertyValue('--scroll-area-overflow-y-start').trim(),
        rootEnd:rootStyle.getPropertyValue('--scroll-area-overflow-y-end').trim(),
        start:style.getPropertyValue('--scroll-area-overflow-y-start').trim(),
        end:style.getPropertyValue('--scroll-area-overflow-y-end').trim(),
        fadeSize:style.getPropertyValue('--operation-scroll-fade-size').trim(),mask,
        scrollTop:viewport.scrollTop,scrollHeight:viewport.scrollHeight,clientHeight:viewport.clientHeight,
        atStart:viewport.hasAttribute('data-at-start'),atEnd:viewport.hasAttribute('data-at-end'),
        overflow:viewport.hasAttribute('data-overflow-y')};
    });
    const assertFade=(state,start,end)=>{
      assert.equal(Number.parseFloat(state.rootStart),start);
      assert.equal(Number.parseFloat(state.rootEnd),end);
      assert.equal(state.start,state.rootStart);assert.equal(state.end,state.rootEnd);
      const fadeSize=Number.parseFloat(state.fadeSize);
      assert.ok(Number.isFinite(fadeSize));
      assert.ok(state.mask!=='none'&&/linear-gradient/i.test(state.mask));
      const compactMask=state.mask.replace(/\s+/g,'').toLowerCase();
      const topStop=Math.min(fadeSize,Number.parseFloat(state.start));
      const bottomFade=Math.min(fadeSize,Number.parseFloat(state.end));
      assert.ok(compactMask.includes(`${topStop}px`),`computed top stop should use min(fade, overflow): ${JSON.stringify(state)}`);
      assert.ok(compactMask.includes(`calc(100%-${bottomFade}px)`)||(bottomFade===0&&compactMask.includes('100%')),
        `computed bottom stop should use min(fade, overflow): ${JSON.stringify(state)}`);
    };
    await d.page.waitForTimeout(250);await d.tick(100);
    const topFade=await readFade();
    assertFade(topFade,0,Number.parseFloat(topFade.rootEnd));assert.ok(Number.parseFloat(topFade.rootEnd)>0);
    assert.equal(topFade.atStart,true);assert.equal(topFade.overflow,true);
    await d.capture('long-notes-top');
    await d.hover('#updateDialogScroll');await d.page.mouse.wheel(0,420);await d.page.waitForTimeout(150);await d.tick(100);await d.page.waitForTimeout(150);
    const middleFade=await readFade();
    assert.ok(middleFade.scrollTop>0);
    assert.ok(Number.parseFloat(middleFade.rootStart)>0&&Number.parseFloat(middleFade.rootEnd)>0,
      `middle state should expose overflow at both edges: ${JSON.stringify(middleFade)}`);
    assertFade(middleFade,Number.parseFloat(middleFade.rootStart),Number.parseFloat(middleFade.rootEnd));
    assert.equal(middleFade.atStart,false);assert.equal(middleFade.atEnd,false);
    assert.notEqual(middleFade.mask,topFade.mask);await d.capture('long-notes-wheel-middle');
    const afterWheel=middleFade.scrollTop;
    await d.page.mouse.wheel(0,-10000);await d.page.waitForTimeout(150);await d.tick(100);await d.page.waitForTimeout(150);
    const beforeKey=await d.page.locator('#updateDialogScroll ui-scroll-area-viewport').evaluate(e=>({scrollTop:e.scrollTop,
      scrollHeight:e.scrollHeight,clientHeight:e.clientHeight,active:document.activeElement.localName}));
    assert.ok(beforeKey.scrollTop<afterWheel);
    await d.focus('#updateDialogScroll ui-scroll-area-viewport');
    assert.equal(await d.page.evaluate(()=>document.activeElement.localName),'ui-scroll-area-viewport');
    await d.page.evaluate(()=>{
      window.__sdkPageDownDebug=null;
      document.addEventListener('keydown',event=>{
        if(event.key==='PageDown')window.__sdkPageDownDebug={target:event.target.localName,targetId:event.target.id,
          defaultPrevented:event.defaultPrevented,active:document.activeElement.localName};
      },{once:true});
    });
    await d.key('PageDown');await d.page.waitForTimeout(150);await d.tick(100);await d.page.waitForTimeout(150);
    let afterKeyTop=await d.page.locator('#updateDialogScroll ui-scroll-area-viewport').evaluate(e=>e.scrollTop);
    for(let attempt=0;attempt<8&&afterKeyTop<=beforeKey.scrollTop;attempt++){
      await d.page.waitForTimeout(50);
      afterKeyTop=await d.page.locator('#updateDialogScroll ui-scroll-area-viewport').evaluate(e=>e.scrollTop);
    }
    const keyboardState=await d.page.evaluate(()=>{
      const viewport=document.querySelector('#updateDialogScroll ui-scroll-area-viewport');
      return {scrollTop:viewport.scrollTop,scrollHeight:viewport.scrollHeight,clientHeight:viewport.clientHeight,
        active:document.activeElement.localName,key:window.__sdkPageDownDebug};
    });
    assert.ok(keyboardState.scrollTop>beforeKey.scrollTop,`PageDown should scroll the focused notes viewport (${JSON.stringify({beforeKey,...keyboardState})})`);
    const keyboardFade=await readFade();
    assert.ok(Number.parseFloat(keyboardFade.rootStart)>0&&Number.parseFloat(keyboardFade.rootEnd)>0);
    assertFade(keyboardFade,Number.parseFloat(keyboardFade.rootStart),Number.parseFloat(keyboardFade.rootEnd));
    await d.page.mouse.wheel(0,10000);await d.page.waitForTimeout(150);await d.tick(100);await d.page.waitForTimeout(150);
    let bottomFade=await readFade();
    for(let attempt=0;attempt<8&&Number.parseFloat(bottomFade.rootEnd)>0;attempt++){
      await d.page.waitForTimeout(50);bottomFade=await readFade();
    }
    assert.ok(Number.parseFloat(bottomFade.rootStart)>0);
    assertFade(bottomFade,Number.parseFloat(bottomFade.rootStart),0);
    assert.equal(bottomFade.atEnd,true);assert.equal(bottomFade.atStart,false);
    assert.notEqual(bottomFade.mask,keyboardFade.mask);await d.capture('long-notes-bottom');
    await watchCloseCompletion();
    await d.click('#updateDialogClose');
    await assertClosedWithoutTriggerFocus();
    assert.deepEqual(await d.page.evaluate(()=>window.__sdkUpdateInstallCalls),[]);

    await d.page.evaluate(()=>window.__sdkUpdateDialog.show({currentVersion:'0.7.2',version:'0.7.3',notes:null,pubDate:'not-a-date',available:true}));
    await d.tick(300);await d.page.waitForTimeout(150);await d.tick(100);await d.page.waitForTimeout(100);
    assert.equal(await d.page.locator('#updateDialogVersion').textContent(),'0.7.3');
    assert.equal(await d.page.locator('#updateDialogDate').isVisible(),false);
    assert.equal(await d.page.locator('#updateDialogDate').getAttribute('datetime'),null);
    assert.equal(await d.page.locator('#updateDialogNotes').textContent(),copy.empty);
    assert.equal(await d.page.locator('#updateDialogScroll ui-scroll-area-viewport').evaluate(e=>e.scrollTop),0);
    const shortFade=await readFade();
    assertFade(shortFade,0,0);assert.equal(shortFade.overflow,false);
    await d.capture('notes-unavailable');
    await watchCloseCompletion();
    await d.click('#updateDialogLater');
    await assertClosedWithoutTriggerFocus();
    assert.deepEqual(await d.page.evaluate(()=>window.__sdkUpdateInstallCalls),[]);

    await d.page.evaluate(()=>window.__sdkUpdateDialog.show({currentVersion:'0.7.3',version:'0.7.4',notes:'A concise release note.',pubDate:'2026-11-17T08:00:00Z',available:true}));
    await d.tick(300);
    assert.equal(await d.page.locator('#updateDialogVersion').textContent(),'0.7.4');
    assert.equal(await d.page.locator('#updateDialogScroll ui-scroll-area-viewport').evaluate(e=>e.scrollTop),0);
    await watchCloseCompletion();
    await d.click('#updateDialogInstall');
    await assertClosedWithoutTriggerFocus();
    assert.deepEqual(await d.page.evaluate(()=>window.__sdkUpdateInstallCalls),['0.7.4']);
    await d.capture('install-once');
  }],
  ['sdk-agent', async d => {
    const path = require('node:path');
    const bundle = require('esbuild').buildSync({
      stdin: { contents: `import './tools/ui_sdk_entry.mjs';import {createAgent} from '@ui-sdk/web/agent';window.__sdkAgent=createAgent({allow:()=>true});`, resolveDir: path.resolve(__dirname, '../..') },
      bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2022',
    }).outputFiles[0].text;
    async function act(ref, value) {
      const pending = d.page.evaluate(({ref,value})=>window.__sdkAgent.act({steps:[{ref,action:'setValue',args:[value]}]}),{ref,value});
      await d.tick(1000);return pending;
    }
    await d.page.route('**/renderer/ui-sdk.js', route => route.fulfill({contentType:'text/javascript',body:bundle}));
    await d.fresh();
    const [select] = await d.page.evaluate(()=>window.__sdkAgent.query({kind:'select'}));
    assert.ok(select.label);assert.ok(select.items.some(item=>item.value==='zh-Hans'));
    await act(select.ref,'zh-Hans');
    assert.equal(await d.page.locator('#languageSelectRoot').evaluate(e=>e.value),'zh-Hans');
    assert.equal(await d.page.locator('#languageSelect').inputValue(),'zh-Hans');
    assert.equal(await d.page.locator('#languageSelectValue').textContent(),'简体中文');
    assert.equal(await d.page.locator('#applyButton').isDisabled(),false);
    await act(select.ref,'__invalid__');
    assert.equal(await d.page.locator('#languageSelect').inputValue(),'zh-Hans');
    await d.page.locator('#languageSelectRoot').evaluate(e=>{e.disabled=true;});
    const disabled = await d.page.evaluate(()=>window.__sdkAgent.query({kind:'select'}));
    assert.equal(disabled[0].actions.includes('setValue'),false);
    await act(select.ref,'zh-Hant');
    assert.equal(await d.page.locator('#languageSelect').inputValue(),'zh-Hans');
    assert.deepEqual((await d.state()).calls,[]);
    await d.capture('agent-selection');
    await d.fresh('nativeOwnedHans');await d.click('#restoreButton');
    const [dialog] = await d.page.evaluate(()=>window.__sdkAgent.query({kind:'alert-dialog'}));
    assert.ok(dialog.buttons.includes(await d.page.locator('#modalSecondaryButton').textContent()));
    assert.ok(dialog.buttons.includes(await d.page.locator('#modalPrimaryButton').textContent()));
    assert.deepEqual((await d.state()).calls,[]);await d.capture('agent-confirmation');
  }],
];
const retained = new Set(['business','permission','guidance','viewport','hand','reduced-motion']);
for (const [name, run] of require('./cases').cases) if (retained.has(name)) cases.push(['business-'+name, run]);
module.exports={cases};
