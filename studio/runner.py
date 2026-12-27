"""Execute registered checks in planned batches. Task JSON cannot supply shell commands."""
from concurrent.futures import ThreadPoolExecutor
from .core import LIMIT, plan


def execute(tasks, check, repair, *, project, retries=2):
    def safe_check(task):
        try:
            result=check(task)
            if not isinstance(result,dict) or type(result.get("ok")) is not bool:
                raise TypeError("检查必须返回布尔字段 ok")
            return result
        except Exception as exc:
            return dict(ok=False,error=type(exc).__name__,detail=str(exc))

    batches=plan(tasks,project)
    history=[]
    with ThreadPoolExecutor(max_workers=LIMIT) as pool:
        for batch in batches:
            results=list(pool.map(safe_check,batch))
            for task,result in zip(batch,results):
                event=dict(task=task['id'],role=task['owner'],check=task['check'],attempts=[result],repairs=[])
                history.append(event)
                while not result['ok'] and "error" not in result and len(event['repairs'])<retries:
                    try:
                        change=repair(task,result)
                    except Exception as exc:
                        event['repair_error']=repr(exc)
                        break
                    if not change:
                        break
                    event['repairs'].append(change)
                    result=safe_check(task)
                    event['attempts'].append(result)
                event['status']='done' if result['ok'] else 'blocked'
            if any(item['status']=='blocked' for item in history):
                return dict(status='blocked',history=history)
    completed={item['task'] for item in history}
    deferred=[t['id'] for t in tasks if t['status']!='done' and t['id'] not in completed]
    return dict(status='pending' if deferred else 'done',history=history,deferred=deferred)
