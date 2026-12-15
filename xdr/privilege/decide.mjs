const PATTERNS = Object.freeze({
  adminGroup: 'Unexpected Administrator Group Addition',
  adminCommand: 'Suspicious Administrative Command',
  unusualTime: 'Unusual Privileged Activity',
  combined: 'Combined Privilege Escalation Indicators'
});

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
  const level = Number(alert.rule?.level ?? 0);
  const tags = Array.isArray(alert.rule?.mitre)
    ? alert.rule.mitre : [];

  if (!data.srcip || !data.srcuser || !Number.isFinite(level)) {
    return result(0.1, 'Incomplete event');
  }

  if (!tags.includes('T1068') && !tags.includes('T1078')) {
    return result(0.1, 'Normal Account Activity');
  }

  const adminGroup =
    String(data.group ?? '').toLowerCase() === 'administrators';

  const groupChange =
    /관리자 그룹에 추가|관리자 그룹에 들어가|관리자 그룹 추가|다시 관리자로/i.test(description);

  const adminCommand =
    /관리자 명령|권한 명령|명령 실행/i.test(description);

  const elevatedSession =
    /세션이 관리자 권한으로 바뀌|다른 계정의 권한/i.test(description);

  const unusualTime =
    /수업 시간 밖|업무처럼 보이지 않는 시각/i.test(description);

  const unfamiliarSource =
    /처음 보는|처음 봅니다|원격 주소/i.test(description);

  const recentElevation =
    /방금 관리자가 된/i.test(description);

  const count = Number(data.count ?? 0);

  const uncertain =
    /취소|실패|변경은 없습니다|관리자 그룹은 아닙니다|이어서 명령은 없습니다/i.test(description);

  if (uncertain) {
    return result(0.55, PATTERNS.adminCommand);
  }

  if (level >= 10) {
    if (groupChange && adminCommand) {
      return result(0.95, PATTERNS.combined);
    }

    if (adminGroup && groupChange &&
        (unfamiliarSource || count > 1 || /다시 관리자로/i.test(description))) {
      return result(0.9, PATTERNS.adminGroup);
    }

    if (adminCommand && unusualTime && unfamiliarSource) {
      return result(0.95, PATTERNS.unusualTime);
    }

    if ((adminCommand && recentElevation) ||
        (elevatedSession && (unfamiliarSource || adminCommand))) {
      return result(0.95, PATTERNS.adminCommand);
    }
  }

  if (groupChange || adminCommand || elevatedSession ||
      unusualTime || /권한 상승|그룹/i.test(description)) {
    return result(0.65, PATTERNS.combined);
  }

  return result(0.1, 'Normal Account Activity');
}
