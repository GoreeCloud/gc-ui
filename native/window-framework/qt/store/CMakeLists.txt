cmake_minimum_required(VERSION 3.21)
project(GwfProfileStore LANGUAGES CXX)
if(NOT CMAKE_SYSTEM_NAME STREQUAL "Linux")
  message(FATAL_ERROR "Linux-only profile store prototype")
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

add_library(gwf_profile_session STATIC ProfileSession.cpp ProfileSession.h StudioScopeSession.cpp StudioScopeSession.h ApplicationRegistry.cpp ApplicationRegistry.h)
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

# Build-tree only developer preview; no install rule or production profile authority.
add_executable(gwf_window_studio_preview studio_main.cpp)
target_link_libraries(gwf_window_studio_preview PRIVATE gwf_profile_session Qt6::Quick)
add_executable(tst_studio_host tst_studio_host.cpp)
target_link_libraries(tst_studio_host PRIVATE gwf_profile_session Qt6::Test Qt6::Quick)
foreach(target gwf_window_studio_preview tst_studio_host)
  target_compile_definitions(${target} PRIVATE
    GWF_PROFILE_MODULE="${CMAKE_CURRENT_SOURCE_DIR}/../../profile.mjs"
    GWF_STUDIO_WINDOW="${CMAKE_CURRENT_SOURCE_DIR}/../StudioWindow.qml"
    GWF_TOKENS="${CMAKE_CURRENT_SOURCE_DIR}/../../../../tokens/gc.tokens.json")
endforeach()
add_test(NAME studio_host COMMAND tst_studio_host)
add_test(NAME studio_smoke COMMAND gwf_window_studio_preview --smoke-test)
set_tests_properties(studio_host studio_smoke PROPERTIES ENVIRONMENT "QT_QPA_PLATFORM=offscreen;QT_QUICK_BACKEND=software" TIMEOUT 30)

# Opt-in owner-local preview only: exact external Qt dependency, no SDK redistribution.
option(GWF_BUILD_OWNER_LOCAL_PACKAGE "Build an owner-local Studio preview archive payload" OFF)
if(GWF_BUILD_OWNER_LOCAL_PACKAGE)
  if(NOT CMAKE_SYSTEM_PROCESSOR MATCHES "^(x86_64|amd64)$")
    message(FATAL_ERROR "Owner-local preview intended for Linux x86-64 only")
  endif()
  get_filename_component(GWF_QT_LIB "${Qt6_DIR}/../.." REALPATH)
  if(NOT IS_ABSOLUTE "${GWF_QT_LIB}" OR NOT EXISTS "${GWF_QT_LIB}/libQt6Core.so.6")
    message(FATAL_ERROR "Exact external Qt library directory unavailable")
  endif()
  add_executable(gwf_studio_package studio_main.cpp)
  target_link_libraries(gwf_studio_package PRIVATE gwf_profile_session Qt6::Quick)
  target_compile_definitions(gwf_studio_package PRIVATE GWF_INSTALLED_PREVIEW=1)
  set_target_properties(gwf_studio_package PROPERTIES
    OUTPUT_NAME gwf-window-studio-preview
    INSTALL_RPATH "${GWF_QT_LIB}"
    INSTALL_RPATH_USE_LINK_PATH FALSE)
  set(GWF_SHARE "share/gwf-window-studio")
  install(TARGETS gwf_studio_package RUNTIME DESTINATION bin COMPONENT WindowStudioPreview)
  install(FILES ../StudioWindow.qml ../StudioEditor.qml ../GcWindow.qml ../CommandNode.qml
    DESTINATION "${GWF_SHARE}/native/window-framework/qt" COMPONENT WindowStudioPreview)
  install(FILES ../../profile.mjs DESTINATION "${GWF_SHARE}/native/window-framework" COMPONENT WindowStudioPreview)
  install(FILES ../../../../tokens/gc.tokens.json DESTINATION "${GWF_SHARE}/tokens" COMPONENT WindowStudioPreview)
  install(FILES ../../../../LICENSE DESTINATION "${GWF_SHARE}" COMPONENT WindowStudioPreview)
endif()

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
