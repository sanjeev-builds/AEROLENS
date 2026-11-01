import test from 'node:test';
import assert from 'node:assert/strict';
import { createEngine,ENGINE_OPTIONS } from '../src/runtime.mjs';
import { TOURS,createInspectionController,componentCopy } from '../src/learning.mjs';
for(const {id:kind} of ENGINE_OPTIONS){
  test(`${kind}: five manual stations reference actual components and stop at boundaries`,()=>{
    const e=createEngine({kind}),control=createInspectionController(e);try{
      const ids=new Set(e.components.map(c=>c.id));assert.equal(TOURS[kind].length,5);
      for(const s of TOURS[kind]){assert.ok(s.parts.length&&s.parts.every(id=>ids.has(id)));assert.equal(s.sentences.length,2);assert.ok(s.sentences.every(text=>text.endsWith('.')));}
      for(const id of ids){const c=componentCopy(kind,id);assert.ok(c.description&&c.relation);}
      control.dispatch('tour:start');assert.equal(control.view().index,0);control.dispatch('tour:prev');assert.equal(control.view().index,0);
      for(let i=1;i<5;i++){control.dispatch('tour:next');assert.equal(control.view().index,i);assert.deepEqual(e.getHighlighted(),TOURS[kind][i].parts);}
      control.dispatch('tour:next');assert.equal(control.view().index,4);control.dispatch('tour:prev');assert.equal(control.view().index,3);
      control.dispatch('tour:exit');assert.equal(control.view(),null);assert.equal(e.snapshot().selected,null);assert.deepEqual(e.getHighlighted(),[]);
    }finally{e.dispose();}
  });
}
test('tour restores prior display/selection/play state without moving any assembly or root',()=>{
  const e=createEngine(),c=createInspectionController(e);try{
    e.setSelected('combustor');e.setCutaway(true);e.setPlaying(true);e.setSeparated(true,{immediate:true});e.update(.1);
    const before=e.snapshot(),positions=Object.values(e.groups).map(g=>g.position.toArray()),root=e.root.matrixWorld.toArray();
    c.dispatch('tour:start');assert.equal(e.snapshot().playing,false);
    for(let i=0;i<5;i++)c.dispatch('tour:next');
    assert.deepEqual(Object.values(e.groups).map(g=>g.position.toArray()),positions);assert.deepEqual(e.root.matrixWorld.toArray(),root);
    c.dispatch('tour:exit');assert.deepEqual(e.snapshot(),before);
  }finally{e.dispose();}
});
test('explicit selection, next component, cutaway, separation and reset end tours consistently',()=>{
  const e=createEngine(),c=createInspectionController(e);try{
    c.dispatch('tour:start');c.dispatch('select:shaft');assert.equal(c.view(),null);assert.equal(c.selected().id,'shaft');
    c.dispatch('tour:start');c.dispatch('tour:next');c.dispatch('cutaway');assert.equal(c.view(),null);assert.equal(e.snapshot().cutaway,false);
    c.dispatch('tour:start');c.dispatch('separate');assert.equal(c.view(),null);assert.equal(e.snapshot().targetSeparation,1);
    c.dispatch('tour:start');c.dispatch('next');assert.equal(c.view(),null);
    c.dispatch('tour:start');c.dispatch('reset');assert.equal(c.view(),null);assert.equal(e.snapshot().selected,null);assert.equal(e.snapshot().cutaway,false);assert.equal(e.snapshot().targetSeparation,0);assert.deepEqual(e.getHighlighted(),[]);
    assert.throws(()=>c.dispatch('select:invented-module'),/Unknown component/);assert.equal(c.dispatch('not-a-command'),false);
  }finally{e.dispose();}
});
test('engine replacement abandons prior lesson and starts with no stale content or highlights',()=>{
  const old=createEngine(),oldControl=createInspectionController(old);oldControl.dispatch('tour:start');oldControl.abandon();old.dispose();
  const next=createEngine({kind:'turboprop'}),nextControl=createInspectionController(next);try{assert.equal(oldControl.view(),null);assert.equal(nextControl.view(),null);assert.equal(nextControl.selected(),null);assert.deepEqual(next.getHighlighted(),[]);
    assert.ok(TOURS.turboprop[2].sentences[1].includes('not separately selectable'));assert.ok(componentCopy('turboprop','fan').description.includes('same selectable module'));
  }finally{next.dispose();}
});
