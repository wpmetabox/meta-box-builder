<?php
use MBB\JsonService;
use MBB\Register;

class RegisterCacheTest extends WP_UnitTestCase {
	private Register $register;

	public function set_up(): void {
		parent::set_up();
		$this->register = new Register();
		delete_option( Register::CACHE_OPTION );
	}

	public function tear_down(): void {
		delete_option( Register::CACHE_OPTION );
		parent::tear_down();
	}

	public function test_cached_result_matches_direct_query_and_skips_wp_query_on_second_call(): void {
		$this->create_meta_box_post( 'book', 'Book' );

		$expected = JsonService::get_meta_boxes( [ 'post_status' => 'publish' ], 'full' );
		$first    = $this->register->get_database_meta_boxes();
		$this->assertSame( $expected, $first );

		$queries = 0;
		$counter = static function ( $posts, $query ) use ( &$queries ) {
			if ( 'meta-box' === $query->get( 'post_type' ) ) {
				++$queries;
			}
			return $posts;
		};
		add_filter( 'posts_pre_query', $counter, 10, 2 );

		$second = $this->register->get_database_meta_boxes();

		remove_filter( 'posts_pre_query', $counter, 10 );

		$this->assertSame( 0, $queries );
		$this->assertSame( $first, $second );
	}

	public function test_cache_clears_on_meta_update(): void {
		$post_id = $this->create_meta_box_post( 'book', 'Book' );
		$this->register->get_database_meta_boxes();

		$meta_box          = get_post_meta( $post_id, 'meta_box', true );
		$meta_box['title'] = 'Book Updated';
		update_post_meta( $post_id, 'meta_box', wp_slash( $meta_box ) );

		$updated = $this->register->get_database_meta_boxes();
		$this->assertSame( 'Book Updated', $updated[ $post_id ]['meta_box']['title'] );
	}

	public function test_cache_clears_on_trash_draft_and_delete(): void {
		$post_id = $this->create_meta_box_post( 'movie', 'Movie' );
		$this->assertCount( 1, $this->register->get_database_meta_boxes() );

		wp_trash_post( $post_id );
		$this->assertCount( 0, $this->register->get_database_meta_boxes() );

		wp_untrash_post( $post_id );
		wp_update_post( [
			'ID'          => $post_id,
			'post_status' => 'publish',
		] );
		$this->assertCount( 1, $this->register->get_database_meta_boxes() );

		wp_update_post( [
			'ID'          => $post_id,
			'post_status' => 'draft',
		] );
		$this->assertCount( 0, $this->register->get_database_meta_boxes() );

		wp_update_post( [
			'ID'          => $post_id,
			'post_status' => 'publish',
		] );
		$this->assertCount( 1, $this->register->get_database_meta_boxes() );

		wp_delete_post( $post_id, true );
		$this->assertCount( 0, $this->register->get_database_meta_boxes() );
	}

	public function test_cache_separates_languages_via_wpml_filter(): void {
		$this->create_meta_box_post( 'book', 'Book EN' );

		$lang   = 'en';
		$filter = static function () use ( &$lang ) {
			return $lang;
		};
		add_filter( 'wpml_current_language', $filter );

		$en = $this->register->get_database_meta_boxes();
		$this->assertCount( 1, $en );

		$lang = 'vi';
		$vi   = $this->register->get_database_meta_boxes();
		$this->assertCount( 1, $vi );

		remove_filter( 'wpml_current_language', $filter );

		$cache = get_option( Register::CACHE_OPTION );
		$this->assertArrayHasKey( 'en', $cache );
		$this->assertArrayHasKey( 'vi', $cache );
	}

	public function test_cache_rebuilds_when_plugin_version_changes(): void {
		$this->create_meta_box_post( 'book', 'Book' );
		update_option( Register::CACHE_OPTION, [
			'version' => 'old',
			'default' => [],
		], false );

		$result = $this->register->get_database_meta_boxes();
		$this->assertCount( 1, $result );

		$cache = get_option( Register::CACHE_OPTION );
		$this->assertSame( MBB_VER, $cache['version'] );
	}

	private function create_meta_box_post( string $id, string $title ): int {
		$post_id = $this->factory()->post->create( [
			'post_type'   => 'meta-box',
			'post_status' => 'publish',
			'post_name'   => $id,
			'post_title'  => $title,
		] );

		$now = time();
		update_post_meta( $post_id, 'meta_box', wp_slash( [
			'id'       => $id,
			'title'    => $title,
			'modified' => $now,
			'fields'   => [
				[
					'_id'  => 'subtitle_1',
					'id'   => 'subtitle',
					'type' => 'text',
					'name' => 'Subtitle',
				],
			],
		] ) );
		update_post_meta( $post_id, 'settings', wp_slash( [
			'object_type' => 'post',
			'modified'    => $now,
		] ) );

		return $post_id;
	}
}
