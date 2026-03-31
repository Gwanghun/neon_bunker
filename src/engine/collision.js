export function checkCollision(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function checkCollisions(listA, listB, callback) {
  for (let i = 0; i < listA.length; i++) {
    if (!listA[i].alive) continue;
    for (let j = 0; j < listB.length; j++) {
      if (!listB[j].alive) continue;
      if (checkCollision(listA[i], listB[j])) {
        callback(listA[i], listB[j]);
      }
    }
  }
}
