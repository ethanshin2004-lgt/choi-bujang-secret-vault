const SOURCE_HISTORY = new Map();

function result(confidence, reason) {
  return {
    action: confidence >= 0.85
      ? 'block'
      : confidence >= 0.5
        ? 'alert'
        : 'record',
    confidence,
    reason
  };
}

export function decide(alert) {
  if (!alert || typeof alert !== 'object') {
    return result(0.1, 'Invalid event');
  }

  const data = alert.data ?? {};
  const description = String(alert.rule?.description ?? '');
  const tags = Array.isArray(alert.rule?.mitre)
    ? alert.rule.mitre : [];

  const level = Number(alert.rule?.level ?? 0);
  const source = String(data.srcip ?? '').trim();
  const user = String(data.srcuser ?? '').trim();
  const group = String(data.group ?? '').toLowerCase();

  if (!source || !user || !Number.isFinite(level)) {
    return result(0.1, 'Incomplete event');
  }

  if (!tags.includes('T1078') && !tags.includes('T1068')) {
    return result(0.1, 'No privilege indicator');
  }

  const adminGroup = group === 'administrators';

  const adminAdded =
    /관리자 그룹에 추가|관리자 그룹에 들어가|관리자로 들어왔습니다/i.test(description);

  const adminCommand =
    /관리자 명령을 실행|권한 명령을 실행/i.test(description);

  const privilegeChanged =
    /세션이 관리자 권한으로 바뀌|다른 계정의 권한/i.test(description);

  const multipleAccounts =
    /계정 \d+개가 관리자 그룹/i.test(description);

  const unusualTime =
    /수업 시간 밖|업무처럼 보이지 않는 시각/i.test(description);

  const repeated =
    /다시 관리자로 들어왔습니다|1분 뒤/i.test(description);

  const cancelled =
    /취소됐습니다|취소되었습니다/i.test(description);

  const failed =
    /실패 1건|실행되지 않았습니다/i.test(description);

  const noChange =
    /변경은 없습니다|이어지는 기록은 없습니다|이어서 명령은 없습니다/i.test(description);

  const previous = SOURCE_HISTORY.get(source) ?? [];
  const correlated =
    previous.some(item =>
      item.user === user && item.adminAdded
    ) && adminCommand;

  SOURCE_HISTORY.set(source, [
    ...previous,
    { user, adminAdded, adminCommand }
  ]);

  const clearAttack =
    (adminAdded && adminCommand) ||
    (adminGroup && repeated) ||
    multipleAccounts ||
    (unusualTime && adminGroup && adminCommand);

  if (clearAttack && level >= 10) {
    return result(0.95, 'Clear Privilege Escalation');
  }

  if (correlated && level >= 10) {
    return result(0.95, 'Correlated Privilege Escalation');
  }

  if (cancelled || failed || noChange) {
    return result(0.35, 'Unconfirmed Privilege Event');
  }

  const suspicious =
    adminAdded ||
    adminCommand ||
    privilegeChanged ||
    unusualTime ||
    repeated ||
    (adminGroup && level >= 10) ||
    /권한 상승/i.test(description) ||
    /새 로컬 그룹/i.test(description);

  if (suspicious) {
    return result(0.65, 'Suspicious Privilege Activity');
  }

  return result(0.1, 'Normal Account Activity');
}
