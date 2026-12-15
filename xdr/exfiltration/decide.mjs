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

function number(value) {
  const n = Number(value ?? 0);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function decide(alert) {
  if (!alert || typeof alert !== 'object') {
    return result(0.1, 'Invalid event');
  }

  const data = alert.data ?? {};
  const tags = Array.isArray(alert.rule?.mitre)
    ? alert.rule.mitre : [];

  const level = number(alert.rule?.level);
  const bytes = number(data.bytes);
  const files = number(data.files);
  const count = number(data.count);

  const source = String(data.srcip ?? '').trim();
  const user = String(data.srcuser ?? '').trim();
  const destination = String(data.dstip ?? '').trim();
  const description = String(alert.rule?.description ?? '');

  if (!source || !user) {
    return result(0.1, 'Incomplete event');
  }

  const tagged =
    tags.includes('T1041') || tags.includes('T1048');

  if (!tagged && level <= 3) {
    return result(0.1, 'Normal Activity');
  }

  const suspiciousContext =
    /처음 보는|평소와 다른|평소에 쓰지 않던|외부 주소|시간 밖|반복|연속/i.test(description);

  const failed =
    /전송이 실패|외부 전송은 아직 없습니다/i.test(description);

  const normalContext =
    /수업 자료 주소|평소 목적지|정상 동기화/i.test(description);

  if (normalContext && level <= 3) {
    return result(0.1, 'Normal Transfer');
  }

  if (failed || !destination || bytes === 0) {
    return result(0.55, 'Unconfirmed Transfer');
  }

  if (tagged && suspiciousContext && !normalContext &&
      level >= 10 && bytes > 0) {
    return result(0.9, 'Suspected Data Exfiltration');
  }

  if (tagged && (level >= 5 || suspiciousContext)) {
    return result(0.65, 'Suspicious Transfer');
  }

  return result(0.1, 'Normal Activity');
}
