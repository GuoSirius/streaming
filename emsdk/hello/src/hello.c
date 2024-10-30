// emrun --browser chrome index.html
// emcc -O2 src/hello.c -o dist/hello.html -sEXPORTED_RUNTIME_METHODS=ccall,cwrap -sEXPORTED_FUNCTIONS=["_main","_factorial"] -sWASM=0
#include <stdio.h>

#include "hello.h"

int main() {
  printf("Hello, world!\n");

  return 0;
}


double factorial(int n) {
  if (n <= 1) {
    return 1;
  }

  return factorial(n - 1) * n;
}
