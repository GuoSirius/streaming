// emrun --browser chrome index.html
// emcc -lembind -O3 src/hello.cpp -o dist/hello-cpp.js --emit-tsd hello-cpp.d.ts -sEXPORTED_RUNTIME_METHODS=ccall,cwrap -sMODULARIZE -sEXPORT_NAME=helloCpp -sWASM=0
#include <stdio.h>
#include <math.h>

#include <emscripten/val.h>
#include <emscripten/bind.h>

using namespace emscripten;

int main() {
  val AudioContext = val::global("AudioContext");
  if (!AudioContext.as<bool>()) {
    printf("No global AudioContext, trying webkitAudioContext\n");
    AudioContext = val::global("webkitAudioContext");
  }

  printf("Got an AudioContext\n");
  val context = AudioContext.new_();
  val oscillator = context.call<val>("createOscillator");

  printf("Configuring oscillator\n");
  oscillator.set("type", val("triangle"));
  oscillator["frequency"].set("value", val(261.63)); // Middle C

  printf("Playing\n");
  oscillator.call<void>("connect", context["destination"]);
  oscillator.call<void>("start", 0);

  printf("All done!\n");
}

float lerp(float a, float b, float t) {
  return (1 - t) * a + t * b;
}

EMSCRIPTEN_BINDINGS(my_module) {
  function("lerp", &lerp);
}

class MyClass {
  public:
    MyClass(int x, std::string y)
      : x(x)
      , y(y)
    {}

    void incrementX() {
      ++x;
    }

    int getX() const { return x; }
    void setX(int x_) { x = x_; }

    static std::string getStringFromInstance(const MyClass& instance) {
      return instance.y;
    }

  private:
    int x;
    std::string y;
};

// Binding code
EMSCRIPTEN_BINDINGS(my_class_example) {
  class_<MyClass>("MyClass")
    .constructor<int, std::string>()
    .function("incrementX", &MyClass::incrementX)
    .property("x", &MyClass::getX, &MyClass::setX)
    .property("x_readonly", &MyClass::getX)
    .class_function("getStringFromInstance", &MyClass::getStringFromInstance)
    ;
}
