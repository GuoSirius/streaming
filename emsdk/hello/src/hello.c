// emrun --browser chrome index.html
// emcc -lembind -O3 src/hello.c -o dist/hello.js -sEXPORTED_RUNTIME_METHODS=ccall,cwrap -sMODULARIZE -sEXPORT_NAME=hello -sEXPORTED_FUNCTIONS=["_main","_factorial"] -sWASM=0

#include <stdio.h>

#include <emscripten.h>
#include <emscripten/html5.h>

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
