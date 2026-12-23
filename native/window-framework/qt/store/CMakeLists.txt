cmake_minimum_required(VERSION 3.21)
project(GoreeCloudWindowFramework LANGUAGES CXX)
if(NOT CMAKE_SYSTEM_NAME STREQUAL "Linux")
  message(FATAL_ERROR "The native window framework supports Linux only")
endif()
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_AUTOMOC ON)
find_package(Qt6 6.12.0 EXACT REQUIRED COMPONENTS Core Qml Test)
enable_testing()
add_library(gwf_profile_store STATIC ProfileStore.cpp ProfileStore.h)
target_link_libraries(gwf_profile_store PUBLIC Qt6::Core Qt6::Qml)
add_executable(tst_profile_store tst_profile_store.cpp)
target_link_libraries(tst_profile_store PRIVATE gwf_profile_store Qt6::Test)
target_compile_definitions(tst_profile_store PRIVATE GWF_PROFILE_MODULE="${CMAKE_CURRENT_SOURCE_DIR}/../../profile.mjs")
add_test(NAME profile_store COMMAND tst_profile_store)

add_library(gwf_profile_session STATIC ProfileSession.cpp ProfileSession.h)
target_link_libraries(gwf_profile_session PUBLIC gwf_profile_store)
find_package(Qt6 6.12.0 EXACT REQUIRED COMPONENTS Quick)
add_executable(tst_profile_session tst_profile_session.cpp)
target_link_libraries(tst_profile_session PRIVATE gwf_profile_session Qt6::Test Qt6::Quick)
target_compile_definitions(tst_profile_session PRIVATE
  GWF_PROFILE_MODULE="${CMAKE_CURRENT_SOURCE_DIR}/../../profile.mjs"
  GWF_STORED_WINDOW="${CMAKE_CURRENT_SOURCE_DIR}/../StoredWindow.qml"
  GWF_TOKENS="${CMAKE_CURRENT_SOURCE_DIR}/../../../../tokens/gc.tokens.json")
add_test(NAME profile_session COMMAND tst_profile_session)
set_tests_properties(profile_session PROPERTIES ENVIRONMENT "QT_QPA_PLATFORM=offscreen;QT_QUICK_BACKEND=software")

# Native result-returning move/resize bridge; trusted host binds before show.
add_library(gwf_system_geometry STATIC SystemGeometryAdapter.h)
set_target_properties(gwf_system_geometry PROPERTIES LINKER_LANGUAGE CXX)
target_link_libraries(gwf_system_geometry PUBLIC Qt6::Quick)
add_executable(tst_system_geometry tst_system_geometry.cpp)
target_link_libraries(tst_system_geometry PRIVATE gwf_system_geometry Qt6::Test)
target_compile_definitions(tst_system_geometry PRIVATE
  GWF_WINDOW="${CMAKE_CURRENT_SOURCE_DIR}/../GcWindow.qml"
  GWF_TOKENS="${CMAKE_CURRENT_SOURCE_DIR}/../../../../tokens/gc.tokens.json")
add_test(NAME system_geometry COMMAND tst_system_geometry)
set_tests_properties(system_geometry PROPERTIES ENVIRONMENT "QT_QPA_PLATFORM=offscreen;QT_QUICK_BACKEND=software" TIMEOUT 30)

# Isolated profile-backed consumer reference, never an installed product.
add_executable(tst_consumer_window tst_consumer_window.cpp)
target_link_libraries(tst_consumer_window PRIVATE gwf_system_geometry gwf_profile_session Qt6::Test)
target_compile_definitions(tst_consumer_window PRIVATE
  GWF_CONSUMER="${CMAKE_CURRENT_SOURCE_DIR}/ConsumerFixture.qml"
  GWF_PROFILE_MODULE="${CMAKE_CURRENT_SOURCE_DIR}/../../profile.mjs"
  GWF_TOKENS="${CMAKE_CURRENT_SOURCE_DIR}/../../../../tokens/gc.tokens.json")
add_test(NAME consumer_window COMMAND tst_consumer_window)
set_tests_properties(consumer_window PROPERTIES ENVIRONMENT "QT_QPA_PLATFORM=offscreen;QT_QUICK_BACKEND=software" TIMEOUT 40)
